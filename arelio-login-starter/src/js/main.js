import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase.js";
import { signInWithGoogle, signInWithEmail, registerWithEmail, resetPassword, logOut } from "./auth.js";

const $ = (selector) => document.querySelector(selector);
const googleButton = $("#googleSignIn");
const emailForm = $("#emailForm");
const statusMessage = $("#statusMessage");
const emailInput = $("#email");
const passwordInput = $("#password");
const submitButton = $("#emailSignIn");
let isRegisterMode = false;

function showMessage(message, type = "error") {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type === "success" ? "success" : ""}`;
}
function setBusy(button, busy, label) {
  button.disabled = busy;
  button.style.opacity = busy ? ".65" : "1";
  button.style.cursor = busy ? "wait" : "pointer";
  if (label) button.textContent = busy ? "Memproses..." : label;
}
function friendlyError(error) {
  const messages = {
    "auth/popup-closed-by-user": "Jendela login ditutup sebelum proses selesai.",
    "auth/popup-blocked": "Popup diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.",
    "auth/unauthorized-domain": "Domain website belum didaftarkan di Firebase Authentication.",
    "auth/invalid-credential": "Email atau password tidak sesuai.",
    "auth/user-not-found": "Akun belum ditemukan. Coba daftar terlebih dahulu.",
    "auth/email-already-in-use": "Email ini sudah terdaftar. Silakan masuk.",
    "auth/weak-password": "Password minimal 6 karakter.",
    "auth/invalid-email": "Format email belum benar.",
    "auth/network-request-failed": "Koneksi internet bermasalah. Coba lagi."
  };
  return messages[error.code] || `Terjadi kendala: ${error.message}`;
}

googleButton.addEventListener("click", async () => {
  setBusy(googleButton, true);
  showMessage("");
  try {
    const user = await signInWithGoogle();
    showSignedIn(user);
  } catch (error) {
    console.error(error);
    showMessage(friendlyError(error));
  } finally {
    setBusy(googleButton, false);
  }
});

emailForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  setBusy(submitButton, true, isRegisterMode ? "Daftar" : "Masuk ke Arelio →");
  showMessage("");
  try {
    const user = isRegisterMode
      ? await registerWithEmail(email, password)
      : await signInWithEmail(email, password);
    showSignedIn(user);
  } catch (error) {
    console.error(error);
    showMessage(friendlyError(error));
  } finally {
    setBusy(submitButton, false, isRegisterMode ? "Buat akun →" : "Masuk ke Arelio →");
  }
});

$("#createAccount").addEventListener("click", () => {
  isRegisterMode = !isRegisterMode;
  $("#createAccount").textContent = isRegisterMode ? "Kembali masuk" : "Daftar sekarang";
  submitButton.textContent = isRegisterMode ? "Buat akun →" : "Masuk ke Arelio →";
  $(".card-heading h2").innerHTML = isRegisterMode ? "Mulai perjalananmu! ✨" : "Halo, Learner! 👋";
  $(".card-heading .muted").textContent = isRegisterMode
    ? "Buat akun Arelio dan mulai atur perjalanan belajarmu."
    : "Masuk untuk melanjutkan perjalanan belajarmu.";
  passwordInput.autocomplete = isRegisterMode ? "new-password" : "current-password";
  showMessage("");
});

$("#forgotPassword").addEventListener("click", async () => {
  const email = emailInput.value.trim();
  if (!email) {
    showMessage("Isi alamat email terlebih dahulu, lalu klik Lupa password.");
    emailInput.focus();
    return;
  }
  try {
    await resetPassword(email);
    showMessage("Link reset password sudah dikirim ke email kamu.", "success");
  } catch (error) {
    showMessage(friendlyError(error));
  }
});

$("#togglePassword").addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  $("#togglePassword").textContent = isHidden ? "Sembunyi" : "Lihat";
});

function showSignedIn(user) {
  const displayName = user.displayName || user.email || "Learner";
  const safeName = displayName.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
  document.querySelector(".login-layout").innerHTML = `
    <section class="col-span-full flex min-h-[560px] flex-col items-center justify-center px-6 py-12 text-center">
      <div class="mb-6 grid h-24 w-24 place-items-center rounded-[2rem] bg-[#e4f4e5] text-5xl">🌱</div>
      <p class="eyebrow">WELCOME TO ARELIO</p>
      <h1 class="mt-3 font-display text-3xl font-extrabold text-ink">Halo, ${safeName}!</h1>
      <p class="mt-3 max-w-sm text-sm leading-6 text-slate-500">Login berhasil. Berikutnya kita bisa membangun dashboard dan halaman My Library.</p>
      <button id="logoutButton" class="mt-8 rounded-xl bg-ink px-8 py-3 text-sm font-bold text-white">Keluar</button>
    </section>`;
  $("#logoutButton").addEventListener("click", async () => {
    await logOut();
    window.location.reload();
  });
}

onAuthStateChanged(auth, (user) => {
  if (user) showSignedIn(user);
});
