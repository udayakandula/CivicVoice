import { MongoBinary, MongoMemoryServer } from 'mongodb-memory-server-core';

const binPath = await MongoBinary.getPath();
console.log('MongoBinary path:', binPath);
const instance = await MongoMemoryServer.create();
console.log('MongoMemoryServer URI:', instance.getUri());
await instance.stop();
