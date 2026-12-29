'use strict';

/**
 * Deterministic EU EUDR TRACES NT WGS84 GeoJSON Polygon Validator.
 * Technical geometry preflight only; not legal advice or TRACES NT certification.
 */

function countDecimals(num) {
  const s = String(num);
  const dotIdx = s.indexOf('.');
  if (dotIdx === -1) return 0;
  return s.slice(dotIdx + 1).replace(/e.*$/i, '').length;
}

function signedArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    area += x1 * y2 - x2 * y1;
  }
  return area / 2;
}

function orient(ax, ay, bx, by, cx, cy) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function onSeg(ax, ay, bx, by, px, py) {
  return (
    Math.min(ax, bx) - 1e-12 <= px &&
    px <= Math.max(ax, bx) + 1e-12 &&
    Math.min(ay, by) - 1e-12 <= py &&
    py <= Math.max(ay, by) + 1e-12
  );
}

function segmentsIntersect(a1, a2, b1, b2) {
  const [x1, y1] = a1;
  const [x2, y2] = a2;
  const [x3, y3] = b1;
  const [x4, y4] = b2;
  const o1 = orient(x1, y1, x2, y2, x3, y3);
  const o2 = orient(x1, y1, x2, y2, x4, y4);
  const o3 = orient(x3, y3, x4, y4, x1, y1);
  const o4 = orient(x3, y3, x4, y4, x2, y2);
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) return true;
  if (o1 === 0 && onSeg(x1, y1, x2, y2, x3, y3)) return true;
  if (o2 === 0 && onSeg(x1, y1, x2, y2, x4, y4)) return true;
  if (o3 === 0 && onSeg(x3, y3, x4, y4, x1, y1)) return true;
  if (o4 === 0 && onSeg(x3, y3, x4, y4, x2, y2)) return true;
  return false;
}

function ringHasSelfIntersection(ring) {
  const segCount = ring.length - 1;
  for (let i = 0; i < segCount; i += 1) {
    for (let j = i + 2; j < segCount; j += 1) {
      if (i === 0 && j === segCount - 1) continue;
      if (segmentsIntersect(ring[i], ring[i + 1], ring[j], ring[j + 1])) return true;
    }
  }
  return false;
}

function validateEudrGeoJsonText(rawText, fileName = 'plot.geojson') {
  let geojson;
  try {
    geojson = JSON.parse(String(rawText || ''));
  } catch (err) {
    return { valid: false, polygonsChecked: 0, findings: [{ ruleId: 'EUDR_INVALID_JSON', severity: 'CRITICAL', file: fileName, message: `Invalid JSON syntax: ${err.message}` }] };
  }
  return validateEudrGeoJson(geojson, fileName);
}

function validateEudrGeoJson(geojson, fileName = 'plot.geojson') {
  const findings = [];
  if (!geojson || typeof geojson !== 'object') {
    return { valid: false, polygonsChecked: 0, findings: [{ ruleId: 'EUDR_INVALID_GEOJSON', severity: 'CRITICAL', file: fileName, message: 'Provide a valid GeoJSON FeatureCollection, Feature, or Polygon.' }] };
  }

  const polygons = [];
  function collectGeom(geom) {
    if (!geom || typeof geom !== 'object') return;
    if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) polygons.push(geom.coordinates);
    else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
      for (const poly of geom.coordinates) polygons.push(poly);
    }
  }
  if (geojson.type === 'FeatureCollection' && Array.isArray(geojson.features)) {
    for (const f of geojson.features) collectGeom(f && f.geometry);
  } else if (geojson.type === 'Feature') {
    collectGeom(geojson.geometry);
  } else {
    collectGeom(geojson);
  }

  if (polygons.length === 0) {
    findings.push({ ruleId: 'EUDR_MISSING_POLYGON_GEOMETRY', severity: 'CRITICAL', file: fileName, message: 'No Polygon or MultiPolygon coordinates found in GeoJSON payload.' });
  }

  polygons.forEach((rings, pIdx) => {
    rings.forEach((ring, rIdx) => {
      if (!Array.isArray(ring) || ring.length < 4) {
        findings.push({ ruleId: 'EUDR_INSUFFICIENT_VERTICES', severity: 'CRITICAL', file: fileName, message: `Polygon #${pIdx + 1} ring #${rIdx + 1} must contain at least 4 coordinates.` });
        return;
      }
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (!Array.isArray(first) || !Array.isArray(last) || Math.abs(first[0] - last[0]) > 1e-9 || Math.abs(first[1] - last[1]) > 1e-9) {
        findings.push({ ruleId: 'EUDR_POLYGON_RING_NOT_CLOSED', severity: 'CRITICAL', file: fileName, message: `Polygon #${pIdx + 1} ring #${rIdx + 1} first coordinate must equal last coordinate.` });
      }
      let lowPrecisionReported = false;
      for (let vIdx = 0; vIdx < ring.length; vIdx += 1) {
        const pt = ring[vIdx];
        if (!Array.isArray(pt) || pt.length < 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) {
          findings.push({ ruleId: 'EUDR_INVALID_COORDINATE', severity: 'CRITICAL', file: fileName, message: `Invalid vertex at polygon #${pIdx + 1}.` });
          return;
        }
        const [lon, lat] = pt;
        if (lon < -180 || lon > 180 || lat < -90 || lat > 90) {
          findings.push({ ruleId: 'EUDR_OUT_OF_WGS84_BOUNDS', severity: 'CRITICAL', file: fileName, message: `Coordinate [${lon}, ${lat}] violates WGS84 (-180..180, -90..90); check [lon, lat] order.` });
          return;
        }
        if (!lowPrecisionReported && (countDecimals(lon) < 6 || countDecimals(lat) < 6)) {
          lowPrecisionReported = true;
          findings.push({ ruleId: 'EUDR_PRECISION_BELOW_6_DECIMALS', severity: 'CRITICAL', file: fileName, message: `Polygon #${pIdx + 1} contains coordinate [${lon}, ${lat}] with < 6 decimal places (EU EUDR mandates >= 6 decimals).` });
        }
      }
      const area = signedArea(ring);
      if (Math.abs(area) < 1e-16) {
        findings.push({ ruleId: 'EUDR_DEGENERATE_ZERO_AREA_POLYGON', severity: 'CRITICAL', file: fileName, message: `Polygon #${pIdx + 1} has zero enclosed area.` });
      } else if (rIdx === 0 && area < 0) {
        findings.push({ ruleId: 'EUDR_RIGHT_HAND_RULE_VIOLATION', severity: 'HIGH', file: fileName, message: `Polygon #${pIdx + 1} exterior ring uses clockwise winding (RFC 7946 requires CCW positive signed area).` });
      } else if (rIdx > 0 && area > 0) {
        findings.push({ ruleId: 'EUDR_HOLE_WINDING_VIOLATION', severity: 'HIGH', file: fileName, message: `Polygon #${pIdx + 1} interior hole ring #${rIdx + 1} must use CW negative signed area.` });
      }
      if (ringHasSelfIntersection(ring)) {
        findings.push({ ruleId: 'EUDR_POLYGON_SELF_INTERSECTION', severity: 'CRITICAL', file: fileName, message: `Polygon #${pIdx + 1} ring #${rIdx + 1} contains crossing/self-intersecting segments rejected by TRACES NT.` });
      }
    });
  });

  return { valid: findings.length === 0, polygonsChecked: polygons.length, findings };
}

function toSarif(findings, version = '1.0.0') {
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: { driver: { name: 'EU EUDR GeoJSON Polygon Linter', version, informationUri: 'https://github.com/xiaomo945/eu-eudr-geojson-linter' } },
      results: findings.map((f) => ({
        ruleId: f.ruleId,
        level: f.severity === 'HIGH' ? 'warning' : 'error',
        message: { text: f.message },
        locations: [{ physicalLocation: { artifactLocation: { uri: f.file }, region: { startLine: 1 } } }]
      }))
    }]
  };
}

module.exports = { validateEudrGeoJson, validateEudrGeoJsonText, toSarif };
