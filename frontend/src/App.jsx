import React, { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export default function App() {
  const [activeTab, setActiveTab] = useState("booking");
  const [currentUser, setCurrentUser] = useState({ id: 2, name: "Nguyen Van A", role: "MEMBER" });

  const [movies, setMovies] = useState([]);
  const [genreFilter, setGenreFilter] = useState("");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showtimes, setShowtimes] = useState([]);
  const [selectedShowtime, setSelectedShowtime] = useState(null);

  const [seats, setSeats] = useState([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [discountCode, setDiscountCode] = useState("");
  const [holdOrder, setHoldOrder] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const [newMovie, setNewMovie] = useState({
    title: "",
    genre: "Hanh dong",
    duration_minutes: 120,
    release_date: "2026-12-15",
    poster_url: "https://placehold.co/300x450",
    description: ""
  });

  const [newShowtime, setNewShowtime] = useState({
    movie_id: 1,
    room_id: 1,
    start_time: "2026-12-15T20:00",
    base_price: 75000
  });

  const fetchMovies = async (genre = "") => {
    const url = genre ? `${API_URL}/movies?genre=${encodeURIComponent(genre)}` : `${API_URL}/movies`;
    const res = await fetch(url);
    const data = await res.json();
    setMovies(data);
  };

  useEffect(() => {
    fetchMovies(genreFilter);
  }, [genreFilter]);

  const handleSelectMovie = async (movie) => {
    setSelectedMovie(movie);
    setSelectedShowtime(null);
    setSeats([]);
    setSelectedSeatIds([]);
    setHoldOrder(null);
    setPaymentResult(null);
    setErrorMsg("");
    const res = await fetch(`${API_URL}/movies/${movie.id}/showtimes`);
    const data = await res.json();
    setShowtimes(data);
  };

  const handleSelectShowtime = async (st) => {
    setSelectedShowtime(st);
    setSelectedSeatIds([]);
    setHoldOrder(null);
    setPaymentResult(null);
    setErrorMsg("");
    const res = await fetch(`${API_URL}/showtimes/${st.id}/seats`);
    const data = await res.json();
    setSeats(data);
  };

  const toggleSeat = (seat) => {
    if (seat.status !== "AVAILABLE" || holdOrder) return;
    setSelectedSeatIds((prev) =>
      prev.includes(seat.id) ? prev.filter((id) => id !== seat.id) : [...prev, seat.id]
    );
  };

  const calculatePreviewTotal = () => {
    if (!selectedShowtime) return 0;
    return selectedSeatIds.reduce((sum, id) => {
      const seat = seats.find((s) => s.id === id);
      if (!seat) return sum;
      const price = Number(selectedShowtime.base_price) + (seat.seat_type === "VIP" ? 25000 : 0);
      return sum + price;
    }, 0);
  };

  const handleHoldSeats = async () => {
    setErrorMsg("");
    if (currentUser.role === "GUEST") {
      setErrorMsg("Vui lòng chuyển sang tài khoản Thành viên để đặt vé.");
      return;
    }
    const res = await fetch(`${API_URL}/bookings/hold`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: currentUser.id,
        showtime_id: selectedShowtime.id,
        seat_ids: selectedSeatIds,
        discount_code: discountCode.trim() || null
      })
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.detail || "Lỗi giữ ghế");
      handleSelectShowtime(selectedShowtime);
      return;
    }
    setHoldOrder(data);
    const seatRes = await fetch(`${API_URL}/showtimes/${selectedShowtime.id}/seats`);
    setSeats(await seatRes.json());
  };

  const handlePayment = async (simulateFail) => {
    setErrorMsg("");
    const res = await fetch(`${API_URL}/bookings/${holdOrder.booking_id}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ simulate_fail: simulateFail })
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.detail || "Lỗi thanh toán");
      return;
    }
    setPaymentResult(data);
    setHoldOrder(null);
    setSelectedSeatIds([]);
    const seatRes = await fetch(`${API_URL}/showtimes/${selectedShowtime.id}/seats`);
    setSeats(await seatRes.json());
  };

  const handleCreateMovie = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/movies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newMovie,
        duration_minutes: Number(newMovie.duration_minutes)
      })
    });
    if (res.ok) {
      alert("Thêm phim thành công!");
      setNewMovie({ ...newMovie, title: "", description: "" });
      fetchMovies(genreFilter);
    }
  };

  const handleCreateShowtime = async (e) => {
    e.preventDefault();
    const formattedTime = newShowtime.start_time.replace("T", " ") + ":00";
    const res = await fetch(`${API_URL}/showtimes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        movie_id: Number(newShowtime.movie_id),
        room_id: Number(newShowtime.room_id),
        start_time: formattedTime,
        base_price: Number(newShowtime.base_price)
      })
    });
    if (res.ok) {
      alert("Thêm suất chiếu thành công!");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <h1 className="text-xl font-bold text-amber-400">CINEBOOKING</h1>
          <nav className="flex gap-2">
            <button
              onClick={() => setActiveTab("booking")}
              className={`px-4 py-1.5 rounded text-sm font-medium ${
                activeTab === "booking" ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300"
              }`}
            >
              Đặt Vé Xem Phim
            </button>
            {currentUser.role === "ADMIN" && (
              <button
                onClick={() => setActiveTab("admin")}
                className={`px-4 py-1.5 rounded text-sm font-medium ${
                  activeTab === "admin" ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300"
                }`}
              >
                Quản Trị (Admin)
              </button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-400">Vai trò hiện tại:</span>
          <select
            value={currentUser.role}
            onChange={(e) => {
              const role = e.target.value;
              if (role === "GUEST") setCurrentUser({ id: 0, name: "Khách vãng lai", role: "GUEST" });
              if (role === "MEMBER") setCurrentUser({ id: 2, name: "Nguyen Van A", role: "MEMBER" });
              if (role === "ADMIN") {
                setCurrentUser({ id: 1, name: "Admin Rạp Phim", role: "ADMIN" });
              } else {
                setActiveTab("booking");
              }
            }}
            className="bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-slate-100"
          >
            <option value="GUEST">Khách vãng lai (Chỉ xem)</option>
            <option value="MEMBER">Thành viên (Nguyen Van A)</option>
            <option value="ADMIN">Quản trị viên (Admin)</option>
          </select>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-6">
        {activeTab === "booking" ? (
          <div className="space-y-8">
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">1. Danh Sách Phim Đang Chiếu</h2>
                <select
                  value={genreFilter}
                  onChange={(e) => setGenreFilter(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-sm"
                >
                  <option value="">Tất cả thể loại</option>
                  <option value="Lich su">Lịch sử</option>
                  <option value="Hoat hinh">Hoạt hình</option>
                  <option value="Hanh dong">Hành động</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {movies.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => handleSelectMovie(m)}
                    className={`cursor-pointer rounded-lg border p-4 transition ${
                      selectedMovie?.id === m.id
                        ? "border-amber-400 bg-slate-900"
                        : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                    }`}
                  >
                    <img
                      src={m.poster_url || "https://placehold.co/300x450"}
                      alt={m.title}
                      className="w-full h-48 object-cover rounded mb-3"
                    />
                    <h3 className="font-bold text-base">{m.title}</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {m.genre} • {m.duration_minutes} phút
                    </p>
                    <p className="text-xs text-slate-300 mt-2 line-clamp-2">{m.description}</p>
                  </div>
                ))}
              </div>
            </section>

            {selectedMovie && (
              <section className="bg-slate-900 border border-slate-800 rounded-lg p-5">
                <h2 className="text-lg font-semibold mb-3">
                  2. Chọn Suất Chiếu — <span className="text-amber-400">{selectedMovie.title}</span>
                </h2>
                {showtimes.length === 0 ? (
                  <p className="text-sm text-slate-400">Chưa có suất chiếu cho phim này.</p>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {showtimes.map((st) => (
                      <button
                        key={st.id}
                        onClick={() => handleSelectShowtime(st)}
                        className={`px-4 py-2 rounded border text-left text-sm ${
                          selectedShowtime?.id === st.id
                            ? "border-amber-400 bg-amber-500/20 text-amber-300"
                            : "border-slate-700 bg-slate-800 hover:border-slate-600"
                        }`}
                      >
                        <div className="font-semibold">{new Date(st.start_time).toLocaleString("vi-VN")}</div>
                        <div className="text-xs text-slate-400">
                          {st.room_name} • Giá gốc: {Number(st.base_price).toLocaleString()}đ
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            {selectedShowtime && (
              <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-lg p-5">
                  <h2 className="text-lg font-semibold mb-4">3. Sơ Đồ Chọn Ghế Trực Quan</h2>
                  <div className="w-full bg-slate-700 text-center text-xs py-1.5 rounded mb-6 tracking-widest text-slate-300">
                    MÀN HÌNH CHIẾU
                  </div>

                  <div className="grid grid-cols-5 gap-3 max-w-md mx-auto">
                    {seats.map((seat) => {
                      const isSelected = selectedSeatIds.includes(seat.id);
                      let btnClass = "bg-slate-800 border-slate-600 hover:border-amber-400";
                      if (seat.seat_type === "VIP") btnClass = "bg-purple-950/60 border-purple-500 hover:border-amber-400";
                      if (seat.status === "HOLDING") btnClass = "bg-yellow-600/40 border-yellow-500 cursor-not-allowed opacity-60";
                      if (seat.status === "BOOKED") btnClass = "bg-red-900/50 border-red-700 cursor-not-allowed opacity-50";
                      if (isSelected) btnClass = "bg-amber-500 border-amber-300 text-slate-950 font-bold";

                      return (
                        <button
                          key={seat.id}
                          disabled={seat.status !== "AVAILABLE"}
                          onClick={() => toggleSeat(seat)}
                          className={`py-2.5 rounded border text-xs transition ${btnClass}`}
                        >
                          {seat.seat_row}{seat.seat_number}
                          <div className="text-[10px] opacity-80">{seat.seat_type === "VIP" ? "VIP" : "Thường"}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap justify-center gap-4 mt-6 text-xs text-slate-300">
                    <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-slate-800 border border-slate-600 inline-block"></i> Ghế thường</span>
                    <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-purple-950 border border-purple-500 inline-block"></i> Ghế VIP (+25k)</span>
                    <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-amber-500 inline-block"></i> Đang chọn</span>
                    <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-yellow-600/40 border border-yellow-500 inline-block"></i> Đang giữ chỗ</span>
                    <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-red-900/50 border border-red-700 inline-block"></i> Đã bán</span>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg font-semibold mb-4">4. Giỏ Vé & Thanh Toán</h2>
                    {errorMsg && (
                      <div className="bg-red-950 border border-red-700 text-red-200 text-xs p-3 rounded mb-4">
                        {errorMsg}
                      </div>
                    )}

                    {!holdOrder && !paymentResult && (
                      <div className="space-y-4 text-sm">
                        <div>
                          <span className="text-slate-400">Ghế đã chọn: </span>
                          <span className="font-semibold text-amber-400">
                            {selectedSeatIds.length === 0
                              ? "Chưa chọn"
                              : selectedSeatIds
                                  .map((id) => {
                                    const s = seats.find((item) => item.id === id);
                                    return s ? `${s.seat_row}${s.seat_number}` : "";
                                  })
                                  .join(", ")}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400">Tạm tính: </span>
                          <span className="font-bold text-base">{calculatePreviewTotal().toLocaleString()}đ</span>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">Mã giảm giá (GIAM20 / GIAM50K)</label>
                          <input
                            type="text"
                            value={discountCode}
                            onChange={(e) => setDiscountCode(e.target.value)}
                            placeholder="Nhập mã nếu đơn >= 150.000đ"
                            className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-sm"
                          />
                        </div>
                        <button
                          disabled={selectedSeatIds.length === 0}
                          onClick={handleHoldSeats}
                          className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold py-2 rounded transition"
                        >
                          Giữ Ghế & Chuyển Thanh Toán
                        </button>
                      </div>
                    )}

                    {holdOrder && (
                      <div className="space-y-4 text-sm">
                        <div className="bg-amber-950/50 border border-amber-500/50 p-3 rounded">
                          <div className="font-semibold text-amber-300">Đang giữ ghế trong 10 phút</div>
                          <div className="text-xs text-slate-300 mt-1">Mã đơn: #{holdOrder.booking_id}</div>
                          <div className="text-base font-bold text-white mt-2">
                            Tổng thanh toán: {Number(holdOrder.total_amount).toLocaleString()}đ
                          </div>
                        </div>

                        <div className="bg-white p-3 rounded text-center text-slate-900">
                          <div className="text-xs font-bold mb-1">QUÉT MÃ QR THANH TOÁN GIẢ LẬP</div>
                          <img
                            src="https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=CINEMA_PAYMENT"
                            alt="QR"
                            className="mx-auto"
                          />
                        </div>

                        <button
                          onClick={() => handlePayment(false)}
                          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 rounded"
                        >
                          Xác Nhận Đã Thanh Toán
                        </button>
                        <button
                          onClick={() => handlePayment(true)}
                          className="w-full bg-rose-700 hover:bg-rose-600 text-white text-xs py-2 rounded"
                        >
                          Giả Lập Lỗi (Trừ Tiền Chưa Xuất Vé)
                        </button>
                      </div>
                    )}

                    {paymentResult && (
                      <div className="space-y-3 text-sm">
                        {paymentResult.status === "PAID" ? (
                          <div className="bg-emerald-950 border border-emerald-600 p-4 rounded">
                            <div className="font-bold text-emerald-400 text-base">Xuất Vé Thành Công!</div>
                            <p className="text-xs text-slate-300 mt-1">
                              Mã đơn #{paymentResult.booking_id} — Số lượng: {paymentResult.tickets.length} vé điện tử.
                            </p>
                          </div>
                        ) : (
                          <div className="bg-rose-950 border border-rose-600 p-4 rounded">
                            <div className="font-bold text-rose-400 text-base">Cảnh Báo Giao Dịch Lỗi</div>
                            <p className="text-xs text-slate-200 mt-1">{paymentResult.message}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form onSubmit={handleCreateMovie} className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4">
              <h2 className="text-lg font-semibold text-amber-400">Thêm Phim Mới</h2>
              <input
                required
                placeholder="Tên phim"
                value={newMovie.title}
                onChange={(e) => setNewMovie({ ...newMovie, title: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Thể loại (VD: Hanh dong)"
                  value={newMovie.genre}
                  onChange={(e) => setNewMovie({ ...newMovie, genre: e.target.value })}
                  className="bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="Thời lượng (phút)"
                  value={newMovie.duration_minutes}
                  onChange={(e) => setNewMovie({ ...newMovie, duration_minutes: e.target.value })}
                  className="bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                />
              </div>
              <input
                required
                type="date"
                value={newMovie.release_date}
                onChange={(e) => setNewMovie({ ...newMovie, release_date: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
              />
              <textarea
                placeholder="Mô tả phim"
                value={newMovie.description}
                onChange={(e) => setNewMovie({ ...newMovie, description: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
              />
              <button type="submit" className="w-full bg-amber-500 text-slate-950 font-semibold py-2 rounded">
                Lưu Phim Mới
              </button>
            </form>

            <form onSubmit={handleCreateShowtime} className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4">
              <h2 className="text-lg font-semibold text-amber-400">Tạo Suất Chiếu Mới</h2>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Chọn Phim</label>
                <select
                  value={newShowtime.movie_id}
                  onChange={(e) => setNewShowtime({ ...newShowtime, movie_id: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                >
                  {movies.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id} - {m.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Thời gian chiếu</label>
                <input
                  required
                  type="datetime-local"
                  value={newShowtime.start_time}
                  onChange={(e) => setNewShowtime({ ...newShowtime, start_time: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Giá vé cơ bản (VNĐ)</label>
                <input
                  required
                  type="number"
                  value={newShowtime.base_price}
                  onChange={(e) => setNewShowtime({ ...newShowtime, base_price: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                />
              </div>
              <button type="submit" className="w-full bg-amber-500 text-slate-950 font-semibold py-2 rounded">
                Tạo Suất Chiếu
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}