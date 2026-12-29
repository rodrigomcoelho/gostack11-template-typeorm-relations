import { DataSource } from 'typeorm';

import dataSource from './dataSource';

let connection: Promise<DataSource> | undefined;

export default (): Promise<DataSource> => {
  connection ??= dataSource.initialize();
  return connection;
};
