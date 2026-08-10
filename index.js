import express from 'express';
import dotenv from 'dotenv';
import connectDB from './db/index.js';
import {User} from './models/user.model.js';

dotenv.config();

const app = express();

app.get('/', (req, res) => {
    res.send('Hello World!');
});

connectDB()
    .then(async () => {
        const user = await User.create({name:'Maheshwari',email:'maheshwari@example.com'});
        console.log('User created:', user);
         const users = await User.find();

        console.log("Users from MongoDB:", users);

        app.listen(process.env.PORT || 8000, () => {
            console.log(
                `Server is running on port ${process.env.PORT || 8000}`
            );
        });
    })
    .catch((err) => {
        console.log('Error connecting to the database:', err);
    });