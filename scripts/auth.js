// פרטי חשבון המנהל הקבוע (בפרויקט אמיתי זה היה מאובטח בצד שרת)
const ADMIN_CREDENTIALS = { email: "wow@gmail.com", username: "admin", password: "wow123" };

// ===== אלמנטים מה-DOM =====
const authForm = document.getElementById("authForm");
const usernameInput = document.getElementById("username");
const usernameField = document.getElementById("usernameField");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const adminLoginBtn = document.getElementById("adminLoginBtn"); // תפיסת כפתור המנהל החדש
const submitBtn = document.getElementById("submitBtn");
const authMessage = document.getElementById("authMessage");
const authSub = document.getElementById("authSub");
const tabs = document.querySelectorAll(".tab");
const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");
const resetPasswordDialog = document.getElementById("resetPasswordDialog");
const resetPasswordForm = document.getElementById("resetPasswordForm");
const resetEmailInput = document.getElementById("resetEmail");
const newPasswordInput = document.getElementById("newPassword");
const resetPasswordMessage = document.getElementById("resetPasswordMessage");
const cancelResetPasswordBtn = document.getElementById("cancelResetPasswordBtn");

let mode = "login";

// ===== מעבר בין התחברות להרשמה =====
const setMode = (newMode) => {
  mode = newMode;
  const isRegister = mode === "register";

  tabs.forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  usernameField.classList.toggle("hidden", !isRegister);
  forgotPasswordBtn.classList.toggle("hidden", isRegister);
  if (adminLoginBtn) {
    adminLoginBtn.classList.toggle("hidden", isRegister); // כפתור מנהל מוצג רק בהתחברות
  }
  passwordInput.autocomplete = isRegister ? "new-password" : "current-password";

  submitBtn.textContent = isRegister ? "יצירת חשבון" : "התחברות";
  authSub.textContent = isRegister ? "פותחים חשבון חדש בכמה שניות" : "התחברו עם שם משתמש וסיסמה";
  showMessage("", false);
};

tabs.forEach((tab) => tab.addEventListener("click", () => setMode(tab.dataset.mode)));

forgotPasswordBtn.addEventListener("click", () => {
  resetEmailInput.value = emailInput.value.trim();
  newPasswordInput.value = "";
  resetPasswordMessage.textContent = "";
  resetPasswordMessage.classList.remove("error", "success");
  resetPasswordDialog.showModal();
  resetEmailInput.focus();
});

cancelResetPasswordBtn.addEventListener("click", () => resetPasswordDialog.close());

resetPasswordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = cleanText(resetEmailInput.value).toLowerCase();
  const newPassword = newPasswordInput.value;

  if (!isValidEmail(email)) {
    showResetMessage("יש להזין כתובת מייל תקינה", true);
    return;
  }
  if (newPassword.length < 4) {
    showResetMessage("הסיסמה צריכה להכיל לפחות 4 תווים", true);
    return;
  }

  const users = getUsers();
  const user = users.find((entry) => (entry.email || "").toLowerCase() === email);
  if (!user) {
    showResetMessage("לא נמצא חשבון עם כתובת המייל הזו", true);
    return;
  }

  user.password = newPassword;
  saveUsers(users);
  emailInput.value = email;
  passwordInput.value = "";
  resetPasswordDialog.close();
  showMessage("הסיסמה עודכנה. אפשר להתחבר עם הסיסמה החדשה.", false);
  passwordInput.focus();
});

function showResetMessage(text, isError) {
  resetPasswordMessage.textContent = text;
  resetPasswordMessage.classList.toggle("error", isError);
  resetPasswordMessage.classList.toggle("success", !isError);
}

const authMenuBtn = document.getElementById("authMenuBtn");
const authMenu = document.getElementById("authMenu");

if (authMenuBtn && authMenu) {
  const setAuthMenuOpen = (open) => {
    authMenu.classList.toggle("open", open);
    authMenuBtn.classList.toggle("open", open);
    authMenuBtn.setAttribute("aria-expanded", String(open));
  };

  authMenuBtn.addEventListener("click", () => {
    setAuthMenuOpen(!authMenu.classList.contains("open"));
  });

  authMenu.querySelectorAll("[data-auth-mode]").forEach((item) => {
    item.addEventListener("click", () => {
      setMode(item.dataset.authMode);
      setAuthMenuOpen(false);
      (mode === "register" ? usernameInput : emailInput).focus();
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setAuthMenuOpen(false);
  });

  document.addEventListener("click", (event) => {
    if (!authMenuBtn.contains(event.target) && !authMenu.contains(event.target)) {
      setAuthMenuOpen(false);
    }
  });
}

// ===== בדיקות קלט =====
const cleanText = (raw) => raw.trim().replace(/\s+/g, " ");           // trim + replace
const isValidEmail = (email) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email);
const hasBadChars = (text) => text.includes("<") || text.includes(">"); // includes
const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();         // השוואת טקסט בלי רגישות לאותיות

// ===== בלחיצה על כפתור כניסת מנהל =====
if (adminLoginBtn) {
  adminLoginBtn.addEventListener("click", (e) => {
    e.preventDefault();

    const email = cleanText(emailInput.value);
    const password = passwordInput.value;

    if (!email || !password) {
      showMessage("יש למלא מייל וסיסמה כדי להיכנס כמנהל", true);
      return;
    }

    if (sameName(email, ADMIN_CREDENTIALS.email) && password === ADMIN_CREDENTIALS.password) {
      logInAndRedirect({ username: "מנהל", email: ADMIN_CREDENTIALS.email, role: "admin" }, "pages/admin.html");
    } else {
      showMessage("פרטי המנהל שגויים", true);
    }
  });
}

// ===== שליחת הטופס (משתמשים רגילים) =====
authForm.addEventListener("submit", (event) => {
  event.preventDefault(); // מונע רענון עמוד

  const email = cleanText(emailInput.value).toLowerCase();
  const username = cleanText(usernameInput.value);
  const password = passwordInput.value;

  if (!isValidEmail(email)) {
    showMessage("יש להזין כתובת מייל תקינה", true);
    return;
  }
  if (password.length < 4) {
    showMessage("הסיסמה צריכה להכיל לפחות 4 תווים", true);
    return;
  }

  const users = getUsers();

  // ----- הרשמה: מייל + שם משתמש + סיסמה -----
  if (mode === "register") {
    if (username.length < 2 || hasBadChars(username)) {
      showMessage("שם משתמש צריך להכיל לפחות 2 תווים, בלי < או >", true);
      return;
    }
    if (users.some((u) => (u.email || "").trim().toLowerCase() === email)) {
      showMessage("המייל הזה כבר רשום. עברו להתחברות", true);
      return;
    }

    users.push({ username, email, password, createdAt: new Date().toLocaleDateString("he-IL") });
    saveUsers(users);
    logInAndRedirect({ username, email, role: "player" }, "pages/menu.html");
    return;
  }

  // ----- התחברות רגילה: מייל + סיסמה -----
  const found = users.find((u) => (u.email || "").toLowerCase() === email);

  if (!found) {
    setMode("register");
    emailInput.value = email;
    showMessage("אינך רשום במערכת", true);
    usernameInput.focus();
    return;
  }
  if (found.password !== password) {
    showMessage("הסיסמה שגויה", true);
    return;
  }
  logInAndRedirect({ username: found.username, email: found.email || "", role: "player" }, "pages/menu.html");
});

function showMessage(text, isError) {
  authMessage.textContent = text;
  authMessage.classList.toggle("error", Boolean(text) && isError);
  authMessage.classList.toggle("success", Boolean(text) && !isError);
}

// שומרת את המשתמש כמחובר, ואחרי רגע קצר (setTimeout) עוברת לדף הבא
function logInAndRedirect(user, destination) {
  setCurrentPlayer(user);
  showMessage("מתחברים...", false);
  setTimeout(() => {
    window.location.href = destination;
  }, 500);
}