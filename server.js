import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { analyze } from './ai.js';

const STATUSES = ['Open', 'Escalated', 'In progress', 'Resolved'];
const memory = [];
let Ticket;
if (process.env.MONGODB_URI) {
  await mongoose.connect(process.env.MONGODB_URI);
  Ticket = mongoose.model('Ticket', new mongoose.Schema({
    _id: String, customer: String, message: String, category: String, priority: String,
    sentiment: String, solution: String, reply: String, source: String, status: String,
    history: [{ _id: false, at: Date, event: String }], createdAt: Date
  }));
}
const all = async () => Ticket ? Ticket.find().sort({ createdAt: -1 }).lean() : memory;

const app = express();
app.use(express.json({ limit: '20kb' }));
app.use(express.static('public'));

app.get('/api/tickets', async (req, res) => res.json(await all()));

app.post('/api/tickets', async (req, res) => {
  const customer = String(req.body?.customer || '').trim().slice(0, 80);
  const message = String(req.body?.message || '').trim().slice(0, 4000);
  if (!customer || !message) return res.status(400).json({ error: 'Enter a name and a complaint.' });

  const ai = await analyze(message);
  const now = new Date();
  const critical = ai.priority === 'Critical';
  const ticket = {
    _id: randomUUID(), customer, message, ...ai,
    status: critical ? 'Escalated' : 'Open', createdAt: now,
    history: [{ at: now, event: `Created as ${ai.category}, ${ai.priority} priority` },
      ...(critical ? [{ at: now, event: 'Auto-escalated to a senior agent' }] : [])]
  };
  if (Ticket) await Ticket.create(ticket); else memory.unshift(ticket);
  res.status(201).json(ticket);
});

app.patch('/api/tickets/:id', async (req, res) => {
  const status = req.body?.status;
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Unknown status.' });
  const entry = { at: new Date(), event: `Status changed to ${status}` };
  let ticket;
  if (Ticket) {
    ticket = await Ticket.findByIdAndUpdate(req.params.id, { status, $push: { history: entry } }, { new: true }).lean();
  } else {
    ticket = memory.find(t => t._id === req.params.id);
    if (ticket) { ticket.status = status; ticket.history.push(entry); }
  }
  ticket ? res.json(ticket) : res.status(404).json({ error: 'Ticket not found.' });
});

app.get('/api/analytics', async (req, res) => {
  const tickets = await all();
  const count = key => tickets.reduce((m, t) => ({ ...m, [t[key]]: (m[t[key]] || 0) + 1 }), {});
  res.json({ total: tickets.length, status: count('status'), category: count('category'),
    priority: count('priority'), sentiment: count('sentiment') });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`ResolveAI on http://localhost:${port} (${Ticket ? 'MongoDB' : 'in-memory'})`));
