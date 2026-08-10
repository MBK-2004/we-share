import mongoose from 'mongoose';
import {DB_NAME} from './constants.js';
import dotenv from 'dotenv';
dotenv.config();
import connectDB from './db/index.js';

connectDB();
