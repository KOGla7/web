/* PhotoLab - JavaScript (3-р гишүүний хэсэг)
   Сервер байхгүй тул өгөгдлийг localStorage-д хадгална. */

const $ = (sel, root = document) => root.querySelector(sel);

/* ---------- localStorage туслах функцууд ---------- */
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
};
const getUsers = () => store.get("pl_users", []);
const getCurrent = () => store.get("pl_current", null);

/* ---------- Navbar: нэвтэрсэн эсэхээр харагдах байдлыг солих ---------- */
function updateNavbar() {
  const box = $("#authLinks");
  if (!box) return;
  const user = getCurrent();
  if (user) {
    box.innerHTML = `
      <li class="nav-item"><a class="nav-link" href="order.html">Захиалга</a></li>
      <li class="nav-item"><a class="nav-link" href="profile.html">${escapeHtml(user.name)}</a></li>
      <li class="nav-item"><a class="nav-link" href="#" id="logoutBtn">Гарах</a></li>`;
    $("#logoutBtn").addEventListener("click", e => {
      e.preventDefault();
      localStorage.removeItem("pl_current");
      location.href = "login.html";
    });
  } else {
    box.innerHTML = `
      <li class="nav-item"><a class="nav-link" href="login.html">Нэвтрэх</a></li>
      <li class="nav-item"><a class="nav-link" href="register.html">Бүртгүүлэх</a></li>`;
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* Нэвтрээгүй хэрэглэгчийг login руу чиглүүлэх */
function requireLogin() {
  if (!getCurrent()) location.href = "login.html";
}

/* Формын талбарын алдаа харуулах */
function setError(input, msg) {
  const err = input.parentElement.querySelector(".error-text");
  if (err) err.textContent = msg || "";
  input.classList.toggle("is-invalid", !!msg);
  return !msg;
}
const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/* Зураг сонгоход урьдчилан харуулах */
function bindPreview(fileInput, imgEl, onLoad) {
  fileInput.addEventListener("change", () => {
    const f = fileInput.files[0];
    if (!f) { imgEl.style.display = "none"; return; }
    if (!f.type.startsWith("image/")) { alert("Зөвхөн зураг сонгоно уу."); fileInput.value = ""; return; }
    const reader = new FileReader();
    reader.onload = () => {
      imgEl.src = reader.result;
      imgEl.style.display = "block";
      if (onLoad) onLoad(reader.result);
    };
    reader.readAsDataURL(f);
  });
}

/* ================= НЭВТРЭХ ================= */
function initLogin() {
  const form = $("#loginForm");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const email = $("#email"), pass = $("#password");
    let ok = true;
    ok = setError(email, validEmail(email.value.trim()) ? "" : "И-мэйл буруу байна.") && ok;
    ok = setError(pass, pass.value ? "" : "Нууц үгээ оруулна уу.") && ok;
    if (!ok) return;

    const user = getUsers().find(u => u.email === email.value.trim().toLowerCase() && u.password === pass.value);
    if (!user) { setError(pass, "И-мэйл эсвэл нууц үг буруу байна."); return; }
    store.set("pl_current", user);
    location.href = "profile.html";
  });
}

/* ================= БҮРТГҮҮЛЭХ ================= */
function initRegister() {
  $("#registerForm").addEventListener("submit", e => {
    e.preventDefault();
    const name = $("#name"), email = $("#email"), pass = $("#password"), pass2 = $("#password2");
    let ok = true;
    ok = setError(name, name.value.trim().length >= 2 ? "" : "Нэрээ оруулна уу (дор хаяж 2 тэмдэгт).") && ok;
    ok = setError(email, validEmail(email.value.trim()) ? "" : "И-мэйл буруу байна.") && ok;
    ok = setError(pass, pass.value.length >= 6 ? "" : "Нууц үг дор хаяж 6 тэмдэгттэй байх ёстой.") && ok;
    ok = setError(pass2, pass2.value === pass.value ? "" : "Нууц үг таарахгүй байна.") && ok;
    if (!ok) return;

    const users = getUsers();
    const mail = email.value.trim().toLowerCase();
    if (users.some(u => u.email === mail)) { setError(email, "Энэ и-мэйл бүртгэлтэй байна."); return; }

    const user = { name: name.value.trim(), email: mail, password: pass.value, phone: "", avatar: "" };
    users.push(user);
    store.set("pl_users", users);
    store.set("pl_current", user);
    location.href = "profile.html";
  });
}

/* Одоогийн хэрэглэгчийг users массивт хадгалах */
function saveCurrentUser(user) {
  const users = getUsers().map(u => (u.email === user.oldEmail ? { ...user, oldEmail: undefined } : u));
  store.set("pl_users", users);
  const clean = { ...user }; delete clean.oldEmail;
  store.set("pl_current", clean);
}

/* ================= ПРОФАЙЛ ================= */
function initProfile() {
  requireLogin();
  const u = getCurrent();
  if (!u) return;
  $("#pName").textContent = u.name;
  $("#pEmail").textContent = u.email;
  $("#pPhone").textContent = u.phone || "Оруулаагүй";
  if (u.avatar) $("#pAvatar").src = u.avatar;

  const orders = store.get("pl_orders", []).filter(o => o.email === u.email);
  $("#pOrderCount").textContent = orders.length;
}

/* ================= ПРОФАЙЛ ЗАСАХ ================= */
function initProfileEdit() {
  requireLogin();
  const u = getCurrent();
  if (!u) return;
  const name = $("#name"), email = $("#email"), phone = $("#phone");
  const curPass = $("#curPass"), newPass = $("#newPass"), newPass2 = $("#newPass2");
  const avatarImg = $("#avatarPreview"), file = $("#avatarFile");

  name.value = u.name; email.value = u.email; phone.value = u.phone || "";
  if (u.avatar) avatarImg.src = u.avatar;
  let newAvatar = u.avatar || "";
  bindPreview(file, avatarImg, data => { newAvatar = data; });
  avatarImg.style.display = "block";

  $("#editForm").addEventListener("submit", e => {
    e.preventDefault();
    let ok = true;
    ok = setError(name, name.value.trim().length >= 2 ? "" : "Нэрээ оруулна уу.") && ok;
    ok = setError(email, validEmail(email.value.trim()) ? "" : "И-мэйл буруу байна.") && ok;
    ok = setError(phone, !phone.value || /^[0-9+\-\s]{8,15}$/.test(phone.value) ? "" : "Утасны дугаар буруу байна.") && ok;

    let password = u.password;
    if (curPass.value || newPass.value || newPass2.value) {
      ok = setError(curPass, curPass.value === u.password ? "" : "Одоогийн нууц үг буруу.") && ok;
      ok = setError(newPass, newPass.value.length >= 6 ? "" : "Шинэ нууц үг дор хаяж 6 тэмдэгт.") && ok;
      ok = setError(newPass2, newPass2.value === newPass.value ? "" : "Нууц үг таарахгүй байна.") && ok;
      if (ok) password = newPass.value;
    }
    if (!ok) return;

    const mail = email.value.trim().toLowerCase();
    if (mail !== u.email && getUsers().some(x => x.email === mail)) { setError(email, "Энэ и-мэйл бүртгэлтэй байна."); return; }

    saveCurrentUser({ oldEmail: u.email, name: name.value.trim(), email: mail, phone: phone.value.trim(), password, avatar: newAvatar });
    location.href = "profile.html";
  });
}

/* ================= ЗАХИАЛГА ================= */
function initOrder() {
  requireLogin();
  const u = getCurrent();
  if (!u) return;
  const file = $("#orderFile"), img = $("#orderPreview"), type = $("#serviceType"), note = $("#note"), msg = $("#orderMsg");
  let imageData = "";
  bindPreview(file, img, data => { imageData = data; });

  /* ?type=... гэж ирвэл үйлчилгээний төрлийг автоматаар сонгох */
  const q = new URLSearchParams(location.search).get("type");
  if (q) type.value = q;

  $("#orderForm").addEventListener("submit", e => {
    e.preventDefault();
    let ok = true;
    ok = setError(type, type.value ? "" : "Үйлчилгээний төрлөө сонгоно уу.") && ok;
    ok = setError(file, imageData ? "" : "Засварлуулах зургаа хавсаргана уу.") && ok;
    ok = setError(note, note.value.length <= 500 ? "" : "Тайлбар 500 тэмдэгтээс хэтэрсэн байна.") && ok;
    if (!ok) { msg.className = "alert-pl err"; msg.textContent = "Мэдээллээ шалгана уу."; return; }

    const orders = store.get("pl_orders", []);
    orders.push({
      id: Date.now(),
      email: u.email,
      type: type.value,
      note: note.value.trim(),
      date: new Date().toLocaleDateString("mn-MN"),
      status: "Хүлээгдэж байна"
      /* зургийг (imageData) том хэмжээтэй тул localStorage-д хадгалахгүй */
    });
    try { store.set("pl_orders", orders); } catch { /* санах ой дүүрвэл алгасна */ }

    msg.className = "alert-pl ok";
    msg.textContent = "Захиалга амжилттай илгээгдлээ. Төлөв: Хүлээгдэж байна.";
    e.target.reset(); img.style.display = "none"; imageData = "";
  });
}

/* ================= ХАЙЛТ ================= */
const SEARCH_DATA = [
  { type: "Үйлчилгээ", title: "Зураг засвар", desc: "Өнгө засвар, гэрэлтүүлэг тохируулах, чанар сайжруулах.", link: "order.html?type=Зураг засвар" },
  { type: "Үйлчилгээ", title: "Фото монтаж", desc: "Хэд хэдэн зургийг нэгтгэж шинэ бүтээл үүсгэх.", link: "order.html?type=Фото монтаж" },
  { type: "Үйлчилгээ", title: "Арын фон солих", desc: "Зургийн арын фоныг хүссэн дүрсээр солих.", link: "order.html?type=Арын фон солих" },
  { type: "Үйлчилгээ", title: "Хөрөг зураг засварлах", desc: "Нүүрний засвар, арьсны өө сэв арилгах.", link: "order.html?type=Хөрөг зураг засварлах" },
  { type: "Бүтээл", title: "Хөрөг зургийн өмнө/дараа", desc: "Хөрөг зураг засварласан жишээ бүтээлүүд.", link: "gallery.html" },
  { type: "Бүтээл", title: "Хотын фото монтаж", desc: "Олон зургийг нэгтгэсэн хотын монтаж.", link: "gallery.html" },
  { type: "Хичээл", title: "Photoshop-ийн үндсэн ойлголт", desc: "Программын орчин, үндсэн хэрэгслүүд.", link: "lessons.html" },
  { type: "Хичээл", title: "Давхарга (Layers) ашиглах", desc: "Давхарга үүсгэх, холих, удирдах.", link: "lessons.html" },
  { type: "Хичээл", title: "Layer Mask болон эффект", desc: "Маск ашиглан зураг нууж, харуулах.", link: "lessons.html" },
  { type: "Хичээл", title: "Өнгө, гэрэлтүүлэг тохируулах", desc: "Curves, Levels, Hue/Saturation.", link: "lessons.html" },
  { type: "Мэдээлэл", title: "Өнгөний зохицол", desc: "Зураг боловсруулахад өнгө хэрхэн сонгох вэ.", link: "news.html" },
  { type: "Мэдээлэл", title: "Композицийн зөвлөмж", desc: "Гурвны дүрэм болон бусад арга.", link: "news.html" }
];

function initSearch() {
  const input = $("#q"), box = $("#results"), count = $("#count"), filter = $("#typeFilter");

  function render() {
    const word = input.value.trim().toLowerCase();
    const type = filter.value;
    const found = SEARCH_DATA.filter(it =>
      (!type || it.type === type) &&
      (!word || (it.title + " " + it.desc + " " + it.type).toLowerCase().includes(word))
    );
    count.textContent = found.length ? `${found.length} үр дүн олдлоо` : "Үр дүн олдсонгүй.";

    const hl = text => {
      if (!word) return escapeHtml(text);
      const re = new RegExp("(" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
      return escapeHtml(text).replace(re, "<mark>$1</mark>");
    };
    box.innerHTML = found.map(it => `
      <div class="col-md-6 col-lg-4">
        <a href="${it.link}" class="text-decoration-none">
          <div class="result-card">
            <span class="badge badge-type mb-2">${it.type}</span>
            <h5 class="text-light">${hl(it.title)}</h5>
            <p class="muted mb-0">${hl(it.desc)}</p>
          </div>
        </a>
      </div>`).join("");
  }

  input.addEventListener("input", render);
  filter.addEventListener("change", render);
  $("#searchForm").addEventListener("submit", e => { e.preventDefault(); render(); });

  const q = new URLSearchParams(location.search).get("q");
  if (q) input.value = q;
  render();
}

/* ---------- Хуудас бүрийн эхлэл ---------- */
document.addEventListener("DOMContentLoaded", () => {
  updateNavbar();
  const page = document.body.dataset.page;
  ({ login: initLogin, register: initRegister, profile: initProfile,
     "profile-edit": initProfileEdit, order: initOrder, search: initSearch }[page] || (() => {}))();
});
