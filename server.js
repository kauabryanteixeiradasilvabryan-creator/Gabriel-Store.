import express from "express";
import { MercadoPagoConfig, Preference } from "mercadopago";
import { randomUUID } from "crypto";

const app = express();

app.use(express.json({ limit: "10kb" }));

// Serviços e preços definidos no servidor
const services = {
  reels: { title: "Edição de Reels", price: 2.00 },
  artes: { title: "Criação de artes e posts", price: 1.00 },
  legendas: { title: "Criação de legendas", price: 1.50 },
  consultoria: { title: "Consultoria de conteúdo", price: 0.50 },
  planejamento: {
    title: "Planejamento de publicações",
    price: 1.00
  }
};

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("Gabriel Store API funcionando!");
});

app.post("/create_preference", async (req, res) => {
  try {
    const token = process.env.MP_ACCESS_TOKEN;

    if (!token) {
      return res.status(503).json({
        error: "Pagamento ainda não configurado."
      });
    }

    const { serviceId, quantity } = req.body;

    const service = services[serviceId];

    if (
      !service ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10
    ) {
      return res.status(400).json({
        error: "Serviço ou quantidade inválidos."
      });
    }

    const client = new MercadoPagoConfig({
      accessToken: token
    });

    const preference = new Preference(client);

    const result = await preference.create({
      body: {
        items: [{
          id: serviceId,
          title: service.title,
          quantity,
          unit_price: service.price,
          currency_id: "BRL"
        }],
        external_reference: randomUUID(),
        back_urls: {
          success: process.env.SUCCESS_URL,
          failure: process.env.FAILURE_URL,
          pending: process.env.PENDING_URL
        },
        auto_return: "approved"
      }
    });

    res.json({
      init_point: result.init_point
    });

  } catch (error) {
    console.error("Erro ao criar pagamento:", error);

    res.status(500).json({
      error: "Não foi possível criar o pagamento."
    });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor iniciado na porta ${PORT}`);
});
