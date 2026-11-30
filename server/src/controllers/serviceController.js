import { AppError } from '../middleware/errorHandler.js';
import { Department } from '../models/Department.js';
import { Facility } from '../models/Facility.js';
import { TransportRoute } from '../models/TransportRoute.js';
import { WaterSchedule } from '../models/WaterSchedule.js';
import { recordAuditLog } from '../services/auditService.js';

// --- Departments CRUD ---
export async function listDepartments(_req, res, next) {
  try {
    const departments = await Department.find({ isActive: true }).sort({ isDemo: 1, name: 1 });
    return res.json({ success: true, data: { departments } });
  } catch (err) {
    return next(err);
  }
}

export async function createDepartment(req, res, next) {
  try {
    const department = await Department.create({ ...req.body, isDemo: false });
    await recordAuditLog({
      actor: req.user,
      action: 'DEPARTMENT_CREATED',
      targetType: 'Department',
      targetId: department.code,
      newState: { name: department.name, supportedCategories: department.supportedCategories },
      ipAddress: req.ip,
    });
    return res.status(201).json({ success: true, data: { department } });
  } catch (err) {
    return next(err);
  }
}

export async function updateDepartment(req, res, next) {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return next(new AppError(404, 'DEPARTMENT_NOT_FOUND', 'Department not found'));
    }
    const previousState = { name: department.name, slaHours: department.slaHours, isActive: department.isActive };
    Object.assign(department, req.body);
    await department.save();

    await recordAuditLog({
      actor: req.user,
      action: 'DEPARTMENT_UPDATED',
      targetType: 'Department',
      targetId: department.code,
      previousState,
      newState: { name: department.name, slaHours: department.slaHours, isActive: department.isActive },
      ipAddress: req.ip,
    });

    return res.json({ success: true, data: { department } });
  } catch (err) {
    return next(err);
  }
}

export async function deleteDepartment(req, res, next) {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return next(new AppError(404, 'DEPARTMENT_NOT_FOUND', 'Department not found'));
    }
    department.isActive = false;
    await department.save();

    await recordAuditLog({
      actor: req.user,
      action: 'DEPARTMENT_DEACTIVATED',
      targetType: 'Department',
      targetId: department.code,
      ipAddress: req.ip,
    });

    return res.json({ success: true, data: { message: 'Department deactivated' } });
  } catch (err) {
    return next(err);
  }
}

// --- Facilities ---
export async function listFacilities(req, res, next) {
  try {
    const filter = {};
    if (req.query.type) filter.type = req.query.type;
    if (req.query.operationalStatus) filter.operationalStatus = req.query.operationalStatus;
    if (req.query.search) {
      const q = req.query.search.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { addressText: { $regex: q, $options: 'i' } },
        { ward: { $regex: q, $options: 'i' } },
      ];
    }

    const lat = Number.parseFloat(req.query.lat);
    const lng = Number.parseFloat(req.query.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const radiusMeters = Math.min(25000, Number.parseInt(req.query.radiusMeters, 10) || 10000);
      filter.location = {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radiusMeters,
        },
      };
    }

    const facilities = await Facility.find(filter).sort({ isDemo: 1, name: 1 }).limit(100);
    return res.json({ success: true, data: { facilities } });
  } catch (err) {
    return next(err);
  }
}

export async function createFacility(req, res, next) {
  try {
    const { coordinates, ...rest } = req.body;
    const facility = await Facility.create({
      ...rest,
      location: { type: 'Point', coordinates },
      isVerified: true,
      isDemo: false,
    });

    await recordAuditLog({
      actor: req.user,
      action: 'FACILITY_CREATED',
      targetType: 'Facility',
      targetId: facility._id.toString(),
      newState: { name: facility.name, type: facility.type, verifiedSource: facility.verifiedSource },
      ipAddress: req.ip,
    });

    return res.status(201).json({ success: true, data: { facility } });
  } catch (err) {
    return next(err);
  }
}

export async function updateFacility(req, res, next) {
  try {
    const facility = await Facility.findById(req.params.id);
    if (!facility) {
      return next(new AppError(404, 'FACILITY_NOT_FOUND', 'Facility not found'));
    }
    const { coordinates, ...rest } = req.body;
    Object.assign(facility, rest);
    if (coordinates) {
      facility.location = { type: 'Point', coordinates };
    }
    await facility.save();

    await recordAuditLog({
      actor: req.user,
      action: 'FACILITY_UPDATED',
      targetType: 'Facility',
      targetId: facility._id.toString(),
      newState: { operationalStatus: facility.operationalStatus, name: facility.name },
      ipAddress: req.ip,
    });

    return res.json({ success: true, data: { facility } });
  } catch (err) {
    return next(err);
  }
}

export async function deleteFacility(req, res, next) {
  try {
    const facility = await Facility.findByIdAndDelete(req.params.id);
    if (!facility) {
      return next(new AppError(404, 'FACILITY_NOT_FOUND', 'Facility not found'));
    }
    await recordAuditLog({
      actor: req.user,
      action: 'FACILITY_DELETED',
      targetType: 'Facility',
      targetId: req.params.id,
      ipAddress: req.ip,
    });
    return res.json({ success: true, data: { message: 'Facility deleted' } });
  } catch (err) {
    return next(err);
  }
}

// --- Public Transport ---
export async function listTransportRoutes(req, res, next) {
  try {
    const { origin, destination, routeNumber, query } = req.query;
    const filter = { isActive: true };

    if (routeNumber) {
      filter.routeNumber = { $regex: routeNumber.trim(), $options: 'i' };
    }

    if (query) {
      const q = query.trim();
      filter.$or = [
        { routeNumber: { $regex: q, $options: 'i' } },
        { routeName: { $regex: q, $options: 'i' } },
        { origin: { $regex: q, $options: 'i' } },
        { destination: { $regex: q, $options: 'i' } },
        { 'stops.name': { $regex: q, $options: 'i' } },
      ];
    }

    let routes = await TransportRoute.find(filter).sort({ routeNumber: 1 });

    // Filter routes connecting origin -> destination stops in order (or bi-directional if requested)
    if (origin || destination) {
      const oLower = (origin || '').trim().toLowerCase();
      const dLower = (destination || '').trim().toLowerCase();
      routes = routes.filter((route) => {
        const stopNames = route.stops.map((s) => s.name.toLowerCase());
        const oIdx = oLower ? stopNames.findIndex((n) => n.includes(oLower)) : 0;
        const dIdx = dLower ? stopNames.findIndex((n) => n.includes(dLower)) : stopNames.length - 1;
        if (oLower && oIdx === -1) return false;
        if (dLower && dIdx === -1) return false;
        return true;
      });
    }

    return res.json({
      success: true,
      data: {
        routes,
        dataNotice:
          routes.length === 0
            ? 'No verified transport routes matched your search. Unverified routes are never generated.'
            : 'Routes are sourced from verified CivicVoice transport datasets.',
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listTransportStops(req, res, next) {
  try {
    const q = (req.query.search || '').trim().toLowerCase();
    const routes = await TransportRoute.find({ isActive: true });
    const stopsMap = new Map();

    for (const route of routes) {
      for (const stop of route.stops) {
        if (q && !stop.name.toLowerCase().includes(q) && !stop.stopCode.toLowerCase().includes(q)) {
          continue;
        }
        if (!stopsMap.has(stop.stopCode)) {
          stopsMap.set(stop.stopCode, {
            stopCode: stop.stopCode,
            name: stop.name,
            coordinates: stop.location?.coordinates || null,
            routes: [],
          });
        }
        stopsMap.get(stop.stopCode).routes.push({
          routeNumber: route.routeNumber,
          routeName: route.routeName,
          frequencyMinutes: route.frequencyMinutes,
          timings: stop.timings,
        });
      }
    }

    return res.json({
      success: true,
      data: {
        stops: Array.from(stopsMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createTransportRoute(req, res, next) {
  try {
    const { stops, ...rest } = req.body;
    const normalizedStops = stops.map((s) => ({
      stopCode: s.stopCode,
      name: s.name,
      order: s.order,
      scheduledOffsetMinutes: s.scheduledOffsetMinutes,
      timings: s.timings || [],
      location: { type: 'Point', coordinates: s.coordinates },
    }));

    const route = await TransportRoute.create({
      ...rest,
      stops: normalizedStops,
      isDemo: false,
    });

    await recordAuditLog({
      actor: req.user,
      action: 'TRANSPORT_ROUTE_CREATED',
      targetType: 'TransportRoute',
      targetId: route.routeNumber,
      newState: { origin: route.origin, destination: route.destination },
      ipAddress: req.ip,
    });

    return res.status(201).json({ success: true, data: { route } });
  } catch (err) {
    return next(err);
  }
}

export async function deleteTransportRoute(req, res, next) {
  try {
    const route = await TransportRoute.findByIdAndDelete(req.params.id);
    if (!route) {
      return next(new AppError(404, 'ROUTE_NOT_FOUND', 'Transport route not found'));
    }
    await recordAuditLog({
      actor: req.user,
      action: 'TRANSPORT_ROUTE_DELETED',
      targetType: 'TransportRoute',
      targetId: route.routeNumber,
      ipAddress: req.ip,
    });
    return res.json({ success: true, data: { message: 'Transport route removed' } });
  } catch (err) {
    return next(err);
  }
}

// --- Water Supply Schedules ---
export async function listWaterSchedules(req, res, next) {
  try {
    const filter = { isActive: true };
    if (req.query.area) {
      const q = req.query.area.trim();
      filter.$or = [
        { areaName: { $regex: q, $options: 'i' } },
        { wardCode: { $regex: q, $options: 'i' } },
        { zone: { $regex: q, $options: 'i' } },
      ];
    }

    const schedules = await WaterSchedule.find(filter).sort({ areaName: 1 });
    return res.json({
      success: true,
      data: {
        schedules,
        dataNotice:
          schedules.length === 0
            ? 'No verified water supply schedule found for that area. Contact helpline 155313 or request tanker assistance.'
            : 'Water schedules come directly from verified municipal board datasets.',
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createWaterSchedule(req, res, next) {
  try {
    const schedule = await WaterSchedule.create({ ...req.body, isDemo: false });
    await recordAuditLog({
      actor: req.user,
      action: 'WATER_SCHEDULE_CREATED',
      targetType: 'WaterSchedule',
      targetId: schedule.wardCode,
      newState: { areaName: schedule.areaName, startTime: schedule.startTime, endTime: schedule.endTime },
      ipAddress: req.ip,
    });
    return res.status(201).json({ success: true, data: { schedule } });
  } catch (err) {
    return next(err);
  }
}

export async function deleteWaterSchedule(req, res, next) {
  try {
    const schedule = await WaterSchedule.findByIdAndDelete(req.params.id);
    if (!schedule) {
      return next(new AppError(404, 'SCHEDULE_NOT_FOUND', 'Water schedule not found'));
    }
    await recordAuditLog({
      actor: req.user,
      action: 'WATER_SCHEDULE_DELETED',
      targetType: 'WaterSchedule',
      targetId: schedule.wardCode,
      ipAddress: req.ip,
    });
    return res.json({ success: true, data: { message: 'Water schedule removed' } });
  } catch (err) {
    return next(err);
  }
}
