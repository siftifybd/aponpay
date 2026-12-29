const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

admin.initializeApp();
const db = admin.firestore();

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

function getOrigin(req) {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `${proto}://${host}`;
}

// POST /api/payment/create  (Create Checkout Session on the SAME domain)
app.post('/api/payment/create', async (req, res) => {
  try {
    const apiKey = req.headers['api-key'] || req.headers['x-api-key'] || req.body.api_key;
    if (!apiKey) {
      return res.status(401).json({ status: 0, message: 'API key is required' });
    }

    const brandsSnap = await db.collection('brands').where('brand_key', '==', apiKey).limit(1).get();
    if (brandsSnap.empty) {
      return res.status(401).json({ status: 0, message: 'Invalid API key' });
    }
    const brand = { id: brandsSnap.docs[0].id, ...brandsSnap.docs[0].data() };

    const { cus_name, cus_email, amount, success_url, cancel_url, webhook_url, metadata } = req.body;
    const numericAmount = parseFloat(amount || '0');
    if (!numericAmount || numericAmount <= 0) {
      return res.status(400).json({ status: 0, message: 'Valid amount is required' });
    }

    const tmpId = 'AXM' + crypto.randomBytes(6).toString('hex').toUpperCase();
    const trxId = 'TRX' + Date.now();
    await db.collection('checkout_sessions').doc(tmpId).set({
      tmp_ids: tmpId,
      transaction_id: trxId,
      uid: brand.uid,
      brand_id: brand.id,
      brand_name: brand.brand_name,
      brand_logo: brand.brand_logo || '',
      mobile_number: brand.mobile_number || '',
      whatsapp_number: brand.whatsapp_number || '',
      support_mail: brand.support_mail || '',
      cus_name: cus_name || 'Customer',
      cus_email: cus_email || '',
      amount: numericAmount,
      fee: 0,
      total_amount: numericAmount,
      currency: 'BDT',
      success_url: success_url || `${getOrigin(req)}/pay/${tmpId}/status/success`,
      cancel_url: cancel_url || `${getOrigin(req)}/pay/${tmpId}/status/cancelled`,
      webhook_url: webhook_url || '',
      metadata: metadata || {},
      status: 'pending',
      created_at: admin.firestore.FieldValue.serverTimestamp()
    });

    return res.json({
      status: 1,
      message: 'Payment link created successfully',
      payment_url: `${getOrigin(req)}/pay/${tmpId}`,
      transaction_id: trxId
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 0, message: 'Server error' });
  }
});

// POST /api/payment/verify
app.post('/api/payment/verify', async (req, res) => {
  try {
    const apiKey = req.headers['api-key'] || req.headers['x-api-key'] || req.body.api_key;
    const { transaction_id } = req.body;
    if (!apiKey || !transaction_id) {
      return res.status(400).json({ status: 'ERROR', message: 'api-key and transaction_id required' });
    }

    const brandsSnap = await db.collection('brands').where('brand_key', '==', apiKey).limit(1).get();
    if (brandsSnap.empty) {
      return res.status(401).json({ status: 'ERROR', message: 'Invalid API key' });
    }

    const trxSnap = await db.collection('transactions')
      .where('transaction_id', '==', transaction_id)
      .limit(1)
      .get();

    if (trxSnap.empty) {
      return res.status(404).json({ status: 'ERROR', message: 'Transaction not found' });
    }

    const trx = trxSnap.docs[0].data();
    return res.json({
      status: trx.status === 'completed' ? 'COMPLETED' : trx.status.toUpperCase(),
      cus_name: trx.cus_name,
      cus_email: trx.cus_email,
      amount: trx.amount,
      payment_method: trx.method,
      transaction_id: trx.transaction_id,
      sender_number: trx.sender_number || '',
      date: trx.created_at
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 'ERROR', message: 'Server error' });
  }
});

// POST /api/device-connect (Android SMS Forwarder pairing)
app.all('/api/device-connect', async (req, res) => {
  try {
    const deviceKey = req.body.device_key || req.query.device_key;
    if (!deviceKey) return res.status(400).json({ status: 0, message: 'device_key required' });

    const snap = await db.collection('devices').where('device_key', '==', deviceKey).limit(1).get();
    if (snap.empty) return res.status(404).json({ status: 0, message: 'Device not found' });

    await snap.docs[0].ref.update({
      connected: true,
      last_seen: admin.firestore.FieldValue.serverTimestamp()
    });
    return res.json({ status: 1, message: 'Device connected successfully' });
  } catch (err) {
    return res.status(500).json({ status: 0, message: 'Server error' });
  }
});

// POST /api/add-data (Android SMS Receiver Webhook)
app.all('/api/add-data', async (req, res) => {
  try {
    const payload = { ...req.query, ...req.body };
    const { device_key, address, message, trx_id, amount } = payload;
    if (!device_key || !message) {
      return res.status(400).json({ status: 0, message: 'device_key and message required' });
    }

    const snap = await db.collection('devices').where('device_key', '==', device_key).limit(1).get();
    if (snap.empty) return res.status(404).json({ status: 0, message: 'Invalid device_key' });
    const device = snap.docs[0].data();

    await db.collection('stored_data').add({
      uid: device.uid,
      device_key,
      address: address || 'MFS',
      message,
      trx_id: trx_id || '',
      amount: parseFloat(amount || '0'),
      status: 'unused',
      created_at: new Date().toISOString()
    });

    return res.json({ status: 1, message: 'SMS data stored' });
  } catch (err) {
    return res.status(500).json({ status: 0, message: 'Server error' });
  }
});

exports.api = onRequest(app);
