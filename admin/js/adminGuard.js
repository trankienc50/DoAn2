const currentUser = JSON.parse(sessionStorage.getItem("currentUser") || "null");

if (!currentUser || currentUser.role !== "admin") {
  alert("Vui lòng đăng nhập bằng tài khoản quản trị.");
  window.location.href = "../../khachHang/Login.html";
}
