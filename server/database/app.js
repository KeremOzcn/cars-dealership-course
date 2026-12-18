const { timingSafeEqual } = require('node:crypto');
const express = require('express');
const mongoose = require('mongoose');
const Dealership = require('./dealership');
const Review = require('./review');
const { dealerships } = require('./data/dealerships.json');
const { reviews } = require('./data/reviews.json');

const app = express();
const port = Number(process.env.PORT || 3030);
const states = new Map(dealerships.flatMap(({ state, st }) => [
  [state.toLowerCase(), state],
  [st.toLowerCase(), state],
]));
const numbers = mongoose.connection.collection('counters');

app.get('/', (_req, res) => res.send('Welcome to the Mongoose API'));

const token = Buffer.from(process.env.DEALER_API_TOKEN || '');
if (token.length) {
  app.use((req, res, next) => {
    const supplied = Buffer.from(req.get('X-Dealer-Token') || '');
    if (supplied.length !== token.length || !timingSafeEqual(supplied, token)) {
      return res.status(401).json({ error: 'Missing or invalid dealer API token' });
    }
    next();
  });
}

app.use(express.json({ limit: '32kb' }));

function route(handler) {
  return (req, res, next) => handler(req, res).catch(next);
}

function dealerId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

app.get('/fetchReviews', route(async (_req, res) => {
  res.json(await Review.find().sort({ id: 1 }).lean());
}));

app.get('/fetchReviews/dealer/:id', route(async (req, res) => {
  const id = dealerId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid dealer ID' });
  res.json(await Review.find({ dealership: id }).sort({ id: -1 }).lean());
}));

app.get('/fetchDealers', route(async (_req, res) => {
  res.json(await Dealership.find().sort({ id: 1 }).lean());
}));

app.get('/fetchDealers/:state', route(async (req, res) => {
  const state = states.get(req.params.state.toLowerCase());
  const dealers = state ? await Dealership.find({ state }).sort({ id: 1 }).lean() : [];
  res.json(dealers);
}));

app.get('/fetchDealer/:id', route(async (req, res) => {
  const id = dealerId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid dealer ID' });
  res.json(await Dealership.find({ id }).lean());
}));

app.post('/insert_review', route(async (req, res) => {
  const { name, dealership, review, purchase, purchase_date, car_make, car_model,
    car_year, sentiment } = req.body || {};
  const dealer = dealerId(dealership);
  if (!dealer || !await Dealership.exists({ id: dealer })) {
    return res.status(404).json({ error: 'Dealer not found' });
  }
  const counter = await numbers.findOneAndUpdate(
    { _id: 'review' }, { $inc: { value: 1 } }, { returnDocument: 'after' }
  );
  const saved = await Review.create({
    id: counter.value, name, dealership: dealer, review, purchase, purchase_date,
    car_make, car_model, car_year, sentiment,
  });
  res.status(201).json(saved);
}));

app.use((error, _req, res, _next) => {
  if (error.name === 'ValidationError' || error.status === 400) {
    return res.status(400).json({ error: 'Invalid request data' });
  }
  if (error.status === 413) {
    return res.status(413).json({ error: 'Request body is too large' });
  }
  console.error(error);
  res.status(500).json({ error: 'Database operation failed' });
});

async function seed(Model, records) {
  await Model.bulkWrite(records.map((record) => ({
    updateOne: {
      filter: { id: record.id },
      update: { $setOnInsert: record },
      upsert: true,
    },
  })));
}

async function start() {
  await mongoose.connect(process.env.MONGO_URL || 'mongodb://mongo_db:27017/dealershipsDB');
  await Promise.all([Dealership.init(), Review.init()]);
  await Promise.all([seed(Dealership, dealerships), seed(Review, reviews)]);
  const lastReview = await Review.findOne().sort({ id: -1 }).select('id').lean();
  await numbers.updateOne({ _id: 'review' }, { $max: { value: lastReview.id } }, { upsert: true });
  app.listen(port, () => console.log(`Dealer API listening on port ${port}`));
}

start().catch(async (error) => {
  console.error('Dealer API startup failed', error);
  await mongoose.disconnect();
  process.exitCode = 1;
});
