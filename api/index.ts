import type {Request,Response} from 'express';
import {CloudStore} from '../server/cloudStore.ts';
import {createCloudApp} from '../server/cloudApp.ts';
let app:ReturnType<typeof createCloudApp>;
export default function handler(req:Request,res:Response){try{app??=createCloudApp(new CloudStore());return app(req,res);}catch{res.status(503).json({message:'Configure Supabase database/storage environment variables.'});}}
