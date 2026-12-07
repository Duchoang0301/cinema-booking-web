CREATE DATABASE IF NOT EXISTS cinema_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cinema_booking;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('GUEST', 'MEMBER', 'ADMIN') DEFAULT 'MEMBER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE movies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    genre VARCHAR(100) NOT NULL,
    duration_minutes INT NOT NULL,
    release_date DATE NOT NULL,
    poster_url VARCHAR(255),
    description TEXT
);

CREATE TABLE rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    total_seats INT NOT NULL
);

CREATE TABLE seats (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_id INT NOT NULL,
    seat_row VARCHAR(5) NOT NULL,
    seat_number INT NOT NULL,
    seat_type ENUM('STANDARD', 'VIP') DEFAULT 'STANDARD',
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
    UNIQUE KEY uq_room_seat (room_id, seat_row, seat_number)
);

CREATE TABLE showtimes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    movie_id INT NOT NULL,
    room_id INT NOT NULL,
    start_time DATETIME NOT NULL,
    base_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    showtime_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    discount_code VARCHAR(50) NULL,
    status ENUM('PENDING', 'PAID', 'CANCELLED', 'FAILED') DEFAULT 'PENDING',
    hold_expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (showtime_id) REFERENCES showtimes(id)
);

CREATE TABLE tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    showtime_id INT NOT NULL,
    seat_id INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (showtime_id) REFERENCES showtimes(id),
    FOREIGN KEY (seat_id) REFERENCES seats(id),
    UNIQUE KEY uq_showtime_seat (showtime_id, seat_id)
);

INSERT INTO users (full_name, email, password_hash, role) VALUES
('Admin Rap Phim', 'admin@cinema.vn', 'admin123', 'ADMIN'),
('Nguyen Van A', 'khach@cinema.vn', '123456', 'MEMBER');

INSERT INTO rooms (name, total_seats) VALUES ('Phong Chieu 01', 10);

INSERT INTO seats (room_id, seat_row, seat_number, seat_type) VALUES
(1, 'A', 1, 'STANDARD'), (1, 'A', 2, 'STANDARD'), (1, 'A', 3, 'STANDARD'), (1, 'A', 4, 'STANDARD'), (1, 'A', 5, 'STANDARD'),
(1, 'B', 1, 'VIP'), (1, 'B', 2, 'VIP'), (1, 'B', 3, 'VIP'), (1, 'B', 4, 'VIP'), (1, 'B', 5, 'VIP');

INSERT INTO movies (title, genre, duration_minutes, release_date, poster_url, description) VALUES
('Dia Dao: Mat Troi Trong Bong Toi', 'Lich su', 128, '2026-04-30', 'https://placehold.co/300x450', 'Phim chien tranh lich su Viet Nam'),
('Tham Tu Lung Danh Conan', 'Hoat hinh', 110, '2026-07-15', 'https://placehold.co/300x450', 'Vu an bi an tren tau cao toc');

INSERT INTO showtimes (movie_id, room_id, start_time, base_price) VALUES
(1, 1, '2026-12-10 19:30:00', 75000),
(2, 1, '2026-12-10 21:30:00', 80000);