import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;
  const query = jest.fn();

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: getDataSourceToken(), useValue: { query } as Partial<DataSource> }],
    }).compile();
    controller = module.get<HealthController>(HealthController);
  });

  describe('health', () => {
    it('returns ok with a timestamp', () => {
      const result = controller.health();
      expect(result.status).toBe('ok');
      expect(typeof result.timestamp).toBe('string');
    });
  });

  describe('ready', () => {
    it('reports the database up when the probe query succeeds', async () => {
      query.mockResolvedValue([{ '?column?': 1 }]);
      const result = await controller.ready();
      expect(result).toMatchObject({ status: 'ok', database: 'up' });
    });

    it('reports degraded when the database probe fails', async () => {
      query.mockRejectedValue(new Error('no db'));
      const result = await controller.ready();
      expect(result).toMatchObject({ status: 'degraded', database: 'down' });
    });
  });
});
