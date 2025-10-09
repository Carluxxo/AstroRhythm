// apod-compare.js
// Compara o título da API com o título real do site APOD
// NOTA: Este script é apenas para desenvolvimento/teste, não é usado no aplicativo principal

// Para usar este script, instale as dependências primeiro:
// npm install node-fetch cheerio

const fetch = require('node-fetch');
const cheerio = require('cheerio');

async function compareApodData() {
  // Use a real API key or get from environment
  const NASA_API_KEY = process.env.NASA_API_KEY || "DEMO_KEY";
  
  try {
    // 1️⃣ Pega o dado da API
    const res = await fetch(`https://api.nasa.gov/planetary/apod?api_key=${NASA_API_KEY}`);
    const apiData = await res.json();

    console.log("===== DADOS DA API =====");
    console.log(`Data: ${apiData.date}`);
    console.log(`Título (API): ${apiData.title}`);
    console.log(`Descrição (API): ${apiData.explanation ? apiData.explanation.substring(0, 100) + "..." : "N/A"}`);
    console.log(`Tipo: ${apiData.media_type}`);
    console.log(`URL: ${apiData.url}`);
    if (apiData.hdurl) {
      console.log(`URL HD: ${apiData.hdurl}`);
    }
    console.log("");

    // 2️⃣ Pega dados do site oficial para comparação
    // NOTA: O site oficial pode ter um atraso e não sempre refletir o item do dia
    const today = new Date();
    const formattedDate = `${today.getFullYear()}_${String(today.getMonth() + 1).padStart(2, '0')}_${String(today.getDate()).padStart(2, '0')}`;
    
    // Tenta pegar o HTML da página específica do dia
    const htmlRes = await fetch(`https://apod.nasa.gov/apod/ap${formattedDate}.html`);
    const html = await htmlRes.text();
    const $ = cheerio.load(html);

    // Extrai o título do site (primeiro <b> dentro do <center>)
    const title = $("center b").first().text().trim();
    const explanation = $("body > center:nth-child(1) > p").text().trim() || 
                      $("body > p").first().text().trim() || 
                      $("center + p").first().text().trim();

    console.log("===== DADOS DO SITE =====");
    console.log(`Título (HTML): ${title}`);
    console.log(`Descrição (HTML): ${explanation ? explanation.substring(0, 100) + "..." : "N/A"}`);
    console.log("");

    // 3️⃣ Comparação
    console.log("===== COMPARAÇÃO =====");
    const titlesMatch = apiData.title.trim() === title.trim();
    console.log(`Títulos coincidem: ${titlesMatch ? '✅ SIM' : '❌ NÃO'}`);
    
    if (!titlesMatch) {
      console.log(`  API: "${apiData.title}"`);
      console.log(`  Site: "${title}"`);
    }
    
    console.log("");
    console.log("===== CONSIDERAÇÕES =====");
    console.log("• O site oficial pode ter um dia de atraso comparado à API");
    console.log("• A API retorna dados para hoje, enquanto o site pode mostrar dados de ontem");
    console.log("• Usar a data explícita no URL do site pode ajudar a alinhar os dados");
    console.log("• Para executar este script, instale as dependências: npm install node-fetch cheerio");
    
  } catch (err) {
    console.error("Erro ao comparar APOD:", err.message);
  }
}

// Execute a comparação
compareApodData();