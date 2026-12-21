import "dotenv/config";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:3000",
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle("EduPath CRM API")
    .setDescription("NestJS backend API for EduPath Study Abroad Consultancy CRM (WhatsApp excluded; pg-boss workers on Postgres)")
    .setVersion("1.0")
    .addBearerAuth()
    .build();
  const doc = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("api/docs", app, doc);

  const port = Number(process.env.PORT || 4000);
  await app.listen(port);
  console.log(`EduPath CRM API running on http://localhost:${port} (docs: /api/docs)`);
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
