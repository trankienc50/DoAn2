(function () {
  function getPromoList() {
    return JSON.parse(localStorage.getItem("khuyenMaiList")) || [];
  }

  function getFlowerCode(item) {
    if (!item) return "";

    const directCode = String(item.maSanPham || item.maHoa || "").trim();
    if (directCode) return directCode.toUpperCase();

    if (item.id !== undefined && item.id !== null) {
      const flowerList = JSON.parse(localStorage.getItem("hoaList")) || [];
      const flower = flowerList.find(
        (hoa) => String(hoa.id) === String(item.id)
      );
      if (flower?.maHoa) return String(flower.maHoa).trim().toUpperCase();
      return ("H" + String(item.id).padStart(3, "0")).toUpperCase();
    }
    return "";
  }

  function isActive(promo, today) {
    const heSo = Number(promo.heSo);
    return (
      heSo > 0 &&
      heSo <= 100 &&
      (!promo.ngayBD || today >= promo.ngayBD) &&
      (!promo.ngayKT || today <= promo.ngayKT)
    );
  }

  function applyPromoToCart(code, cart) {
    const normalizedCode = String(code || "").trim().toUpperCase();
    const today = new Date();
    const todayKey =
      today.getFullYear() + "-" +
      String(today.getMonth() + 1).padStart(2, "0") + "-" +
      String(today.getDate()).padStart(2, "0");

    const items = Array.isArray(cart) ? cart : [];
    const tongTienGoc = items.reduce(
      (total, item) => total + Number(item.price || 0) * Number(item.quantity || 0),
      0
    );

    if (!normalizedCode) {
      return { tongTienGoc, tienGiamGia: 0, tongTien: tongTienGoc, khuyenMai: null };
    }

    const promo = getPromoList().find(
      (item) => String(item.maKM || "").trim().toUpperCase() === normalizedCode
    );
    if (!promo || !isActive(promo, todayKey)) {
      return { tongTienGoc, tienGiamGia: 0, tongTien: tongTienGoc, khuyenMai: null };
    }

    const eligibleTotal = items.reduce((total, item) => {
      const itemCode = getFlowerCode(item);
      return itemCode === String(promo.maHoa || "").trim().toUpperCase()
        ? total + Number(item.price || 0) * Number(item.quantity || 0)
        : total;
    }, 0);

    const tienGiamGia = eligibleTotal > 0
      ? Math.min(tongTienGoc, Math.round(eligibleTotal * Number(promo.heSo) / 100))
      : 0;

    return {
      tongTienGoc,
      tienGiamGia,
      tongTien: Math.max(0, tongTienGoc - tienGiamGia),
      khuyenMai: tienGiamGia > 0 ? {
        maKM: promo.maKM,
        maHoa: promo.maHoa,
        heSo: Number(promo.heSo)
      } : null
    };
  }

  function applyBestPromoToCart(cart) {
    const items = Array.isArray(cart) ? cart : [];
    let bestResult = applyPromoToCart("", items);

    getPromoList().forEach((promo) => {
      if (!promo?.maKM) return;
      const result = applyPromoToCart(promo.maKM, items);
      if (result.tienGiamGia > bestResult.tienGiamGia) {
        bestResult = result;
      }
    });

    return bestResult;
  }

  window.PromoHelper = {
    applyPromoToCart,
    applyBestPromoToCart,
    getPromoList,
    getFlowerCode
  };
})();
