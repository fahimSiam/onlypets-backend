import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pet } from './entities/pet.entity';

@Injectable()
export class PetsService {
  constructor(
    @InjectRepository(Pet)
    private readonly petRepo: Repository<Pet>,
  ) {}

  async create(ownerId: string, data: Partial<Pet>): Promise<Pet> {
    const pet = this.petRepo.create({ ...data, ownerId });
    return this.petRepo.save(pet);
  }

  async findById(id: string): Promise<Pet> {
    const pet = await this.petRepo.findOne({
      where: { id },
      relations: ['owner'],
    });
    if (!pet) throw new NotFoundException('Pet not found');
    return pet;
  }

  async findByOwner(ownerId: string): Promise<Pet[]> {
    return this.petRepo.find({ where: { ownerId } });
  }

  async update(
    id: string,
    ownerId: string,
    data: Partial<Pet>,
  ): Promise<Pet> {
    const pet = await this.findById(id);
    if (pet.ownerId !== ownerId) throw new ForbiddenException();
    Object.assign(pet, data);
    return this.petRepo.save(pet);
  }

  async delete(id: string, ownerId: string): Promise<void> {
    const pet = await this.findById(id);
    if (pet.ownerId !== ownerId) throw new ForbiddenException();
    await this.petRepo.remove(pet);
  }

  async addPoints(petId: string, points: number): Promise<void> {
    await this.petRepo.increment({ id: petId }, 'totalPoints', points);
  }
}
