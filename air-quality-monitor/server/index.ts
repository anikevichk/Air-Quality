import express from "express";
import cors from "cors";
import airRoutes from "./routes/air";
import teamRoutes from "./routes/about";
import sensorsRoutes from "./routes/sensors"; // Новий роут для датчиків
import locationsRoutes from "./routes/locations"  // <-- добавляем импорт


const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.use("/air-quality", airRoutes);
app.use("/team", teamRoutes);
app.use("/sensors", sensorsRoutes); // Додаємо новий роут
app.use("/locations", locationsRoutes)  // <-- теперь доступно по /locations


app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});