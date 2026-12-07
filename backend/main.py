from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import movie_router, booking_router

app = FastAPI(title="Cinema Booking API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(movie_router.router)
app.include_router(booking_router.router)

@app.get("/")
def health_check():
    return {"status": "ok", "message": "Cinema Booking API is running"}