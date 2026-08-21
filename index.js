const express = require('express')
const dotenv = require('dotenv')
const cors = require('cors')
const app = express()
dotenv.config()
const port = process.env.PORT
const uri = process.env.MONGO_URI;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const { createRemoteJWKSet, jwtVerify } = require('jose-cjs')


app.use(express.json())
app.use(cors())

app.get('/', (req, res) => {
    res.send('Server is running')
})

app.listen(port, () => {
    console.log(`Running in port ${port}`);
})

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

const JWKS = createRemoteJWKSet(
    new URL(`${process.env.CLIENT_URL}/api/auth/jwks`)
)

const verifyToken = async (req, res, next) => {
    const isLogin = req?.headers.authorization
    if (!isLogin) {
        return res.status(401).json({ message: 'Unauthorized' })
    }
    const token = isLogin.split(' ')[1]
    if (!token) {
        return res.status(401).json({ message: 'Unauthorized' })
    }

    try {
        const { payload } = await jwtVerify(token, JWKS)
        console.log(payload);
        next()
    }
    catch (error){
        return res.status(403).json({ message: 'Forbiden' })
    }
}

async function run() {
    try {
        // await client.connect();

        const db = client.db('wandarlust')
        const destinationCollection = db.collection('destinations')
        const bookingCollection = db.collection('booking')

        app.post('/destinations', async (req, res) => {
                const destionationInfo = req.body
                const result = await destinationCollection.insertOne(destionationInfo)
                res.send(result)
            })

        app.post('/booking', verifyToken, async (req, res) => {
            const info = req.body
            const result = await bookingCollection.insertOne(info)
            res.send(result)
        })

        app.get('/booking', verifyToken, async (req, res) => {
            const result = await bookingCollection.find().toArray()
            res.send(result)
        })

        app.get('/booking/:userId', verifyToken, async (req, res) => {
            const id = req.params.userId
            const result = await bookingCollection.find({ userId: id }).toArray()
            res.send(result)
        })

        app.delete('/booking/:id', verifyToken, async (req, res) => {
            const id = req.params.id
            const query = {
                _id: new ObjectId(id)
            }
            const result = await bookingCollection.deleteOne(query)
            res.send(result)
        })

        app.get('/destinations', async (req, res) => {
            const result = await destinationCollection.find().toArray()
            res.send(result)
        })

        app.get('/destinations/:id', verifyToken, async (req, res) => {
            const id = req.params.id
            const query = {
                _id: new ObjectId(id)
            }
            const result = await destinationCollection.findOne(query)
            res.send(result)
        })

        app.patch('/destinations/:id', async (req, res) => {
            const id = req.params.id
            const updatedData = await req.body
            const result = await destinationCollection.updateOne(
                { _id: new ObjectId(id) },
                { $set: updatedData }
            )
            res.send(result)
        })

        app.delete('/destinations/:id', async (req, res) => {
            const id = req.params.id
            const query = {
                _id: new ObjectId(id)
            }
            const result = await destinationCollection.deleteOne(query)
            res.send(result)
        })


        // await client.db("admin").command({ ping: 1 });
        // console.log("Pinged your deployment. You successfully connected to MongoDB!");
    }

    finally {
        // await client.close();
    }
}

run().catch(console.dir);