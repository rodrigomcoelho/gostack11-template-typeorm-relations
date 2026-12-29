import 'reflect-metadata';
import { readFileSync } from 'fs';
import { DataSource } from 'typeorm';

const options = JSON.parse(readFileSync('ormconfig.json', 'utf8'));

export default new DataSource({
  ...options,
  database:
    process.env.NODE_ENV === 'test'
      ? 'gostack_desafio09_tests'
      : options.database,
});
