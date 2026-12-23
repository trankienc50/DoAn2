const currentUser = JSON.parse(sessionStorage.getItem("currentUser") || "null");

if (!currentUser || currentUser.role !== "admin") {
  alert("Vui lòng đăng nhập bằng tài khoản quản trị.");
  window.location.href = "../../khachHang/Login.html";
}

// Chuyển trang khi click vào sidebar
const navItems = document.querySelectorAll(".nav-item");

navItems.forEach((item) => {
  item.addEventListener("click", () => {
    navItems.forEach((i) => i.classList.remove("active"));
    item.classList.add("active");
    const page = item.dataset.page;
    if (page !== "index.html") {
      window.location.href = page;
    }
  });
});

// Lấy dữ liệu từ localStorage và hiển thị tổng số
function loadStats() {
  const hoa = JSON.parse(localStorage.getItem("hoaList") || "[]");
  const danhMuc = JSON.parse(localStorage.getItem("danhMucList") || "[]");
  const daBan = JSON.parse(localStorage.getItem("soldList") || "[]");
  const km = JSON.parse(localStorage.getItem("khuyenMaiList") || "[]");

  const totalHoa = document.getElementById("totalHoa");
  const totalDanhMuc = document.getElementById("totalDanhMuc");
  const totalDaBan = document.getElementById("totalDaBan");
  const totalKM = document.getElementById("totalKM");

  if (totalHoa) totalHoa.innerText = hoa.length;
  if (totalDanhMuc) totalDanhMuc.innerText = danhMuc.length;
  if (totalDaBan) totalDaBan.innerText = daBan.length;
  if (totalKM) totalKM.innerText = km.length;

}

loadStats();
