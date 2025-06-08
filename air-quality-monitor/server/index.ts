import express from "express";
import cors from "cors";
import airRoutes from "./routes/air";
import teamRoutes from "./routes/about";
import sensorsRoutes from "./routes/sensors";
import locationsRoutes from "./routes/locations";
import measurementsRouter from "./routes/measurements";
import alertsRoutes from './routes/alerts';
import thresholds from "./routes/thresholds";
import aggregatesRouter from "./routes/aggregates";
import adminRoutes from './routes/admin';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.use("/air-quality", airRoutes);
app.use("/team", teamRoutes);
app.use("/sensors", sensorsRoutes);
app.use("/locations", locationsRoutes)
app.use("/measurements", measurementsRouter)
app.use("/alerts", alertsRoutes);
app.use("/pollutants", thresholds);
app.use("/aggregates", aggregatesRouter);
app.use('/admin', adminRoutes);


app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});