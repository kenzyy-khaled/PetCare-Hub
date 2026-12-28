import type { Request, Response } from 'express';
import type { AuthRequest } from '../auth/auth.middleware.js';
import {
  handleRouteError,
  parsePositiveInt,
} from '../../utils/http.js';
import {
  createVetAppointment,
  getClinicAvailability,
  listMyAppointments,
  listVetAppointments,
  respondToAppointmentByOwner,
  updateAppointmentStatusByVet,
  updateVetAvailability,
} from './appointments.service.js';

export async function getAvailabilityController(req: Request, res: Response) {
  try {
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;
    const vetIdParam =
      typeof req.query.veterinarianId === 'string' && req.query.veterinarianId.trim()
        ? parsePositiveInt(req.query.veterinarianId, 'veterinarianId')
        : undefined;

    const availability = await getClinicAvailability({
      date,
      veterinarianId: vetIdParam,
    });
    return res.status(200).json(availability);
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to load clinic availability',
      'Get clinic availability error:'
    );
  }
}

export async function updateAvailabilityController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const result = await updateVetAvailability(
      user.userId,
      req.body?.openHours,
      req.body?.clinicName
    );
    return res.status(200).json({
      message: 'Clinic availability updated successfully',
      ...result,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to update clinic availability',
      'Update clinic availability error:'
    );
  }
}

export async function createAppointmentController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const petId = parsePositiveInt(req.body?.petId, 'petId');
    const veterinarianId =
      req.body?.veterinarianId !== undefined && req.body?.veterinarianId !== ''
        ? parsePositiveInt(req.body.veterinarianId, 'veterinarianId')
        : undefined;

    const appointment = await createVetAppointment(user.userId, {
      petId,
      veterinarianId,
      appointmentDate: req.body?.appointmentDate,
      timeSlot: req.body?.timeSlot,
      reason: req.body?.reason,
      notes: req.body?.notes,
    });

    return res.status(201).json({
      message: 'Appointment request submitted successfully',
      appointment,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to create vet appointment',
      'Create vet appointment error:'
    );
  }
}

export async function listMyAppointmentsController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const appointments = await listMyAppointments(user.userId);
    return res.status(200).json({
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to load your appointments',
      'List owner appointments error:'
    );
  }
}

export async function listVetAppointmentsController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const appointments = await listVetAppointments(user.userId, user.role);
    return res.status(200).json({
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to load clinic appointments',
      'List vet appointments error:'
    );
  }
}

export async function updateAppointmentStatusController(
  req: Request,
  res: Response
) {
  try {
    const user = (req as AuthRequest).user!;
    const id = parsePositiveInt(req.params.id, 'appointment ID');
    const appointment = await updateAppointmentStatusByVet(
      id,
      user.userId,
      user.role,
      {
        status: req.body?.status,
        proposedDate: req.body?.proposedDate,
        proposedTime: req.body?.proposedTime,
      }
    );
    return res.status(200).json({
      message: 'Appointment status updated successfully',
      appointment,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to update appointment status',
      'Update appointment status error:'
    );
  }
}

export async function respondAppointmentController(req: Request, res: Response) {
  try {
    const user = (req as AuthRequest).user!;
    const id = parsePositiveInt(req.params.id, 'appointment ID');
    const appointment = await respondToAppointmentByOwner(
      id,
      user.userId,
      req.body?.action
    );
    return res.status(200).json({
      message: 'Appointment updated successfully',
      appointment,
    });
  } catch (error) {
    return handleRouteError(
      res,
      error,
      'Failed to respond to appointment',
      'Respond appointment error:'
    );
  }
}
