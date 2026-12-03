import express, { Application, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import routes from "./routes/indexRoutes";
import { env } from "./config/env";
import { errorHandler } from "./middlewares/errorHandler";
import { swaggerDocs } from "./config/swagger";

const app: Application = express();

// Segurança e parsing
app.use(helmet());
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// Evita cache de respostas da API (dados sensíveis / tokens)
app.use("/api", (_req: Request, res: Response, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// CORS configurável via variável de ambiente
const allowedOrigins = env.corsOrigin.split(",").map((origin) => origin.trim());
app.use(
  cors({
    origin: env.nodeEnv === "production" ? allowedOrigins : true,
    credentials: true,
  })
);

// Rate limiting global da API
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Muitas requisições. Tente novamente mais tarde." },
  // Nos testes automatizados o limite atrapalharia a suíte
  skip: () => env.nodeEnv === "test",
});
app.use("/api", globalLimiter);

// Rate limiting estrito para autenticação
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Muitas tentativas de login. Aguarde um minuto." },
  skip: () => env.nodeEnv === "test",
});
app.use("/api/auth/login", authLimiter);

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

// Documentação Swagger
swaggerDocs(app);

// Rotas
app.use("/api", routes);

// 404 - rota não encontrada
app.use((req: Request, res: Response) => {
  res.status(404).json({ message: "Rota não encontrada" });
});

// Tratamento de erros global (respeita err.status, ex.: AuthError 401/404)
app.use(errorHandler);

export default app;
