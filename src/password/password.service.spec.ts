import { Test, TestingModule } from '@nestjs/testing';
import { PasswordService } from '@/password/password.service';
import { beforeEach, describe, expect, it } from 'vitest';

describe('PasswordService', () => {
  let passwordService: PasswordService;
  const rawPassword = 'Test1234.';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PasswordService],
    }).compile();

    passwordService = module.get<PasswordService>(PasswordService);
  });

  describe('hash', () => {
    it('should return a hash different from the raw password', async () => {
      const hashedPassword = await passwordService.hash(rawPassword);

      expect(rawPassword).not.toBe(hashedPassword);
    });

    it('should produce different hashes for the same password', async () => {
      const firstHash = await passwordService.hash(rawPassword);
      const secondHash = await passwordService.hash(rawPassword);

      expect(firstHash).not.toBe(secondHash);
    });
  });

  describe('compare', () => {
    it('should return true when the password matches the hash', async () => {
      const hashedPassword = await passwordService.hash(rawPassword);

      expect(await passwordService.compare(rawPassword, hashedPassword)).toBe(
        true,
      );
    });

    it('should return false when the password does not match the hash', async () => {
      const hashedPassword = await passwordService.hash(rawPassword);

      expect(
        await passwordService.compare('OtherPassword1234.', hashedPassword),
      ).toBe(false);
    });
  });
});
