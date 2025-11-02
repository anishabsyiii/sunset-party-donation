const express = require('express');
const axios = require('axios');
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS untuk komunikasi dengan Roblox
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Store donasi terakhir (simpel in-memory storage)
let latestDonations = [];
const MAX_DONATIONS = 50;

// Roblox Messaging Service Config
// GANTI dengan milik kamu di Render.com nanti!
const ROBLOX_UNIVERSE_ID = process.env.ROBLOX_UNIVERSE_ID || 'YOUR_UNIVERSE_ID_HERE';
const ROBLOX_API_KEY = process.env.ROBLOX_API_KEY || 'YOUR_ROBLOX_API_KEY_HERE';

// Fungsi untuk kirim notifikasi ke semua server Roblox
async function sendToRobloxServers(donationData) {
  try {
    const response = await axios.post(
      `https://apis.roblox.com/messaging-service/v1/universes/${ROBLOX_UNIVERSE_ID}/topics/DonationAlert`,
      {
        message: JSON.stringify(donationData)
      },
      {
        headers: {
          'x-api-key': ROBLOX_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('✅ Berhasil kirim ke Roblox:', response.data);
    return true;
  } catch (error) {
    console.error('❌ Error kirim ke Roblox:', error.response?.data || error.message);
    return false;
  }
}

// Endpoint untuk menerima webhook dari Saweria/BagiBagi
app.post('/webhook/donation', async (req, res) => {
  console.log('📩 Webhook diterima:', JSON.stringify(req.body, null, 2));
  
  try {
    // Parse data dari Saweria/BagiBagi
    // Sesuaikan dengan struktur data dari platform yang kamu pakai
    let donorName, message, amount;
    
    // Format untuk Saweria (sesuaikan jika perlu)
    if (req.body.donor_name || req.body.name) {
      donorName = req.body.donor_name || req.body.name || 'Anonymous';
      message = req.body.message || req.body.msg || req.body.note || '';
      amount = parseInt(req.body.amount || req.body.nominal || req.body.total || 0);
    }
    // Format untuk BagiBagi (sesuaikan jika perlu)
    else if (req.body.supporter_name) {
      donorName = req.body.supporter_name || 'Anonymous';
      message = req.body.supporter_message || '';
      amount = parseInt(req.body.amount || 0);
    }
    // Format umum lainnya
    else {
      donorName = req.body.donorName || req.body.donor || req.body.from || 'Anonymous';
      message = req.body.message || req.body.text || req.body.msg || '';
      amount = parseInt(req.body.amount || req.body.value || req.body.rupiah || 0);
    }
    
    console.log(`💰 Parsed: ${donorName} - Rp ${amount.toLocaleString('id-ID')} - "${message}"`);
    
    // Filter: minimal Rp 50.000
    if (amount < 50000) {
      console.log(`⚠️ Donasi terlalu kecil: Rp ${amount.toLocaleString('id-ID')}`);
      return res.json({ 
        success: true, 
        message: 'Donasi diterima tapi di bawah minimal Rp 50.000',
        amount: amount
      });
    }

    // Format data untuk Roblox
    const donationData = {
      donorName: donorName,
      message: message,
      amount: amount,
      timestamp: Date.now()
    };

    // Simpan ke storage
    latestDonations.unshift(donationData);
    if (latestDonations.length > MAX_DONATIONS) {
      latestDonations = latestDonations.slice(0, MAX_DONATIONS);
    }

    // Kirim ke semua server Roblox
    const sent = await sendToRobloxServers(donationData);

    console.log(`✨ Donasi diproses: ${donorName} - Rp ${amount.toLocaleString('id-ID')}`);
    
    res.json({ 
      success: true, 
      message: 'Donasi berhasil diproses',
      sentToRoblox: sent,
      data: donationData
    });

  } catch (error) {
    console.error('❌ Error processing webhook:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Endpoint untuk Roblox cek donasi terbaru (backup method)
app.get('/api/donations/latest', (req, res) => {
  res.json({
    success: true,
    donations: latestDonations.slice(0, 10)
  });
});

// Health check endpoint (PENTING untuk Render agar tidak sleep!)
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    message: '🎮 SUNSET PARTY Donation System',
    totalDonations: latestDonations.length,
    uptime: process.uptime(),
    robloxConfigured: ROBLOX_UNIVERSE_ID !== 'YOUR_UNIVERSE_ID_HERE',
    timestamp: new Date().toISOString()
  });
});

// Ping endpoint untuk UptimeRobot
app.get('/ping', (req, res) => {
  res.send('pong');
});

// Debug endpoint - lihat raw webhook data terakhir (untuk testing)
let lastWebhookData = null;
app.post('/webhook/debug', (req, res) => {
  lastWebhookData = req.body;
  console.log('🔍 Debug webhook received:', JSON.stringify(req.body, null, 2));
  res.json({ success: true, received: req.body });
});

app.get('/webhook/debug', (req, res) => {
  res.json({ 
    lastWebhookData: lastWebhookData,
    note: 'POST ke /webhook/debug untuk test webhook'
  });
});

// Test endpoint untuk simulasi donasi (untuk testing)
app.get('/api/test-donation', async (req, res) => {
  const testDonation = {
    donorName: 'Test Donor',
    message: 'Thank you for the amazing game! This is a test donation.',
    amount: 100000,
    timestamp: Date.now()
  };
  
  latestDonations.unshift(testDonation);
  const sent = await sendToRobloxServers(testDonation);
  
  res.json({ 
    success: true, 
    message: 'Test donation sent!',
    sentToRoblox: sent,
    data: testDonation
  });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server berjalan di port ${PORT}`);
  console.log(`📡 Webhook URL: /webhook/donation`);
  console.log(`🔍 Debug URL: /webhook/debug`);
  console.log(`🧪 Test URL: GET /api/test-donation`);
  console.log(`💓 Ping URL: /ping`);
  
  if (ROBLOX_UNIVERSE_ID === 'YOUR_UNIVERSE_ID_HERE') {
    console.warn('⚠️  WARNING: Roblox Universe ID belum di-set!');
  }
  if (ROBLOX_API_KEY === 'YOUR_ROBLOX_API_KEY_HERE') {
    console.warn('⚠️  WARNING: Roblox API Key belum di-set!');
  }
});