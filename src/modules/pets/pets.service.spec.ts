import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { PetsService } from './pets.service';
import { Pet } from './entities/pet.entity';

const mockPet: Partial<Pet> = {
  id: 'pet-1',
  ownerId: 'user-1',
  name: 'Rex',
  totalPoints: 100,
};

const mockPetRepo = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  find: jest.fn(),
  remove: jest.fn(),
  increment: jest.fn(),
};

describe('PetsService', () => {
  let service: PetsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PetsService,
        { provide: getRepositoryToken(Pet), useValue: mockPetRepo },
      ],
    }).compile();
    service = module.get<PetsService>(PetsService);
  });

  describe('create', () => {
    it('creates a pet for the owner', async () => {
      mockPetRepo.create.mockReturnValue(mockPet);
      mockPetRepo.save.mockResolvedValue(mockPet);
      const result = await service.create('user-1', { name: 'Rex' });
      expect(mockPetRepo.create).toHaveBeenCalledWith({ name: 'Rex', ownerId: 'user-1' });
      expect(result).toEqual(mockPet);
    });
  });

  describe('findById', () => {
    it('returns the pet when found', async () => {
      mockPetRepo.findOne.mockResolvedValue(mockPet);
      expect(await service.findById('pet-1')).toEqual(mockPet);
    });

    it('throws NotFoundException when missing', async () => {
      mockPetRepo.findOne.mockResolvedValue(null);
      await expect(service.findById('bad')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates when caller owns the pet', async () => {
      mockPetRepo.findOne.mockResolvedValue({ ...mockPet });
      mockPetRepo.save.mockImplementation((p) => Promise.resolve(p));
      const result = await service.update('pet-1', 'user-1', { name: 'Max' });
      expect(result.name).toBe('Max');
    });

    it('throws ForbiddenException for a non-owner', async () => {
      mockPetRepo.findOne.mockResolvedValue({ ...mockPet });
      await expect(service.update('pet-1', 'other', { name: 'Max' })).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('delete', () => {
    it('removes the pet when caller owns it', async () => {
      mockPetRepo.findOne.mockResolvedValue({ ...mockPet });
      mockPetRepo.remove.mockResolvedValue(undefined);
      await service.delete('pet-1', 'user-1');
      expect(mockPetRepo.remove).toHaveBeenCalled();
    });

    it('throws ForbiddenException for a non-owner', async () => {
      mockPetRepo.findOne.mockResolvedValue({ ...mockPet });
      await expect(service.delete('pet-1', 'other')).rejects.toThrow(ForbiddenException);
    });
  });

  describe('addPoints', () => {
    it('increments totalPoints', async () => {
      mockPetRepo.increment.mockResolvedValue(undefined);
      await service.addPoints('pet-1', 25);
      expect(mockPetRepo.increment).toHaveBeenCalledWith({ id: 'pet-1' }, 'totalPoints', 25);
    });
  });
});
