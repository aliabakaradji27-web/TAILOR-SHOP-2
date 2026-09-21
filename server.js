const express = require("express");
const bodyParser = require("body-parser");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(express.static(__dirname));

app.post("/buy", (req, res) => {
  const { phone, network, amount } = req.body;

  console.log("Buying airtime:", phone, network, amount);

  // ⚠️ Here is where real API will go
  res.json({
    success: true,
    message: "Airtime purchase successful!"
  });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});