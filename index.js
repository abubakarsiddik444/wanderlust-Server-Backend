const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const uri = process.env.MONGODB_URL || process.env.MONGGODB_URL;

if (!uri) {
  console.error("MongoDB URI not found. Set MONGODB_URL or MONGGODB_URL in your .env file.");
  process.exit(1);
}

app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  req.url = req.url.replace(/\/+/g, "/");
  next();
});

const client = new MongoClient(uri);
let destinationCollection;
let bookingCollection;

async function connectToMongoDB() {
  try {
    await client.connect();

    const db = client.db("wanderlust");
    destinationCollection = db.collection("destinations");
    bookingCollection = db.collection("bookings");
    console.log("You successfully connected to MongoDB!");
    return client;


  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    throw err;
  }
}

async function disconnectFromMongoDB() {
  await client.close();
}

app.get(["/destination", "/destinations"], async (req, res) => {
  const results = await destinationCollection.find().toArray();
  res.json(results);

});

app.get(["/destination/:id", "/destinations/:id"], async (req, res) => {
  const {id} = req.params

  const result = await destinationCollection.findOne({ _id: new ObjectId(id) });

  res.json(result);
})



app.patch(["/destination/:id", "/destinations/:id"], async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;

  console.log(updateData);

  const result = await destinationCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updateData }
  );

  res.json(result);

})

app.post(["/booking", "/"], async (req, res) => {
  if (!bookingCollection) {
    return res.status(503).json({ message: "MongoDB not connected yet" });
  }

  const bookingData = req.body;
  const result = await bookingCollection.insertOne(bookingData);

  res.json(result);
});


app.delete(["/destination/:id", "/destinations/:id"], async (req, res) => {
  if (!destinationCollection) {
    return res.status(503).json({ message: "MongoDB not connected yet" });
  }

  const { id } = req.params;
  const result = await destinationCollection.deleteOne({ _id: new ObjectId(id) });
  res.json(result);
});



app.get("/booking/:userId", async (req, res) => {
  const { userId } = req.params;

  if (!bookingCollection) {
    return res.status(503).json({ message: "MongoDB not connected yet" });
  }

  app.delete('/booking/:bookingId', async (req, res) => {
    const {bookingId} = req.params;
    const result = await bookingCollection.deleteOne({_id: new ObjectId(bookingId)})

    res.json(result)
  })

  const result = await bookingCollection.find({ userId }).toArray();
  res.json(result);
});

app.get("/", (req, res) => {
  res.send("Server is running fine!");
});

app.post(["/destination", "/destinations"], async (req, res) => {
  if (!destinationCollection) {
    return res.status(503).json({ message: "MongoDB not connected yet" });
  }

  try {
    const destinationData = req.body;
    console.log("Received destination:", destinationData);

    const result = await destinationCollection.insertOne(destinationData);
    res.status(201).json({ success: true, insertedId: result.insertedId });
  } catch (err) {
    console.error("Failed to save destination:", err.message);
    res.status(500).json({ message: "Failed to save destination", error: err.message });
  }
});

async function startServer() {
  try {
    await connectToMongoDB();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Server could not start:", err.message);
    process.exit(1);
  }
}

startServer();

module.exports = {
  connectToMongoDB,
  disconnectFromMongoDB,
};
