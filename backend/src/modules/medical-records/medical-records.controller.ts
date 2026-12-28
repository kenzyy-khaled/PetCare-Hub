
import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';

import {
  createMedicalRecord,
  getPetMedicalRecords,
  getVetMedicalRecords,
  getMedicalRecordById,
} from './medical-records.service.js';

// Create a medical record
export async function addMedicalRecord(
  req: Request,
  res: Response
) {
  try {
    const user = (req as AuthRequest).user;

    if (!user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const petId = Number(req.body.petId);

    if (!Number.isInteger(petId) || petId <= 0) {
      return res.status(400).json({
        message: 'Invalid pet ID',
      });
    }

    if (
      typeof req.body.diagnosis !== 'string' ||
      !req.body.diagnosis.trim()
    ) {
      return res.status(400).json({
        message: 'Diagnosis is required',
      });
    }

    const record = await createMedicalRecord(
      {
        petId,
        diagnosis: req.body.diagnosis.trim(),
        symptoms: req.body.symptoms,
        treatment: req.body.treatment,
        prescription: req.body.prescription,
        notes: req.body.notes,
        visitDate: req.body.visitDate,
      },
      user.userId
    );

    if (!record) {
      return res.status(404).json({
        message: 'Pet not found',
      });
    }

    return res.status(201).json({
      message: 'Medical record created successfully',
      record,
    });
  } catch (error) {
    console.error('Create medical record error:', error);

    return res.status(500).json({
      message: 'Failed to create medical record',
    });
  }
}

// Get all medical records for a pet
export async function getPetMedicalRecordsController(
  req: Request,
  res: Response
) {
  try {
    const user = (req as AuthRequest).user;

    if (!user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const petId = Number(req.params.petId);

    if (!Number.isInteger(petId) || petId <= 0) {
      return res.status(400).json({
        message: 'Invalid pet ID',
      });
    }

    const records = await getPetMedicalRecords(
      petId,
      user.userId,
      user.role
    );

    if (!records) {
      return res.status(404).json({
        message: 'Pet not found',
      });
    }

    return res.status(200).json({
      message: 'Medical records retrieved successfully',
      count: records.length,
      records,
    });
  } catch (error) {
    console.error('Get medical records error:', error);

    return res.status(500).json({
      message: 'Failed to retrieve medical records',
    });
  }
}

// Get all medical records authored by veterinarian (or all for admin)
export async function getVetMedicalRecordsController(
  req: Request,
  res: Response
) {
  try {
    const user = (req as AuthRequest).user;
    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    const records = await getVetMedicalRecords(user.userId, user.role);
    return res.status(200).json({
      message: 'Medical records retrieved successfully',
      count: records.length,
      records,
    });
  } catch (error) {
    console.error('Get vet medical records error:', error);
    return res.status(500).json({
      message: 'Failed to retrieve medical records',
    });
  }
}

// Get one medical record
export async function getMedicalRecordByIdController(
  req: Request,
  res: Response
) {
  try {
    const user = (req as AuthRequest).user;

    if (!user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const recordId = Number(req.params.id);

    if (!Number.isInteger(recordId) || recordId <= 0) {
      return res.status(400).json({
        message: 'Invalid medical record ID',
      });
    }

    const record = await getMedicalRecordById(
      recordId,
      user.userId
    );

    if (!record) {
      return res.status(404).json({
        message: 'Medical record not found',
      });
    }

    return res.status(200).json({
      message: 'Medical record retrieved successfully',
      record,
    });
  } catch (error) {
    console.error('Get medical record error:', error);

    return res.status(500).json({
      message: 'Failed to retrieve medical record',
    });
  }
}
