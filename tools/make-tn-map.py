#!/usr/bin/env python3
"""Builds assets/maps/tamil-nadu.svg (the base map) from Natural Earth data (public domain).

Usage: python3 tools/make-tn-map.py <ne_10m_admin_1_states_provinces.geojson> <ne_10m_admin_0_countries.geojson>
Download both from https://github.com/nvkelso/natural-earth-vector (geojson folder).
The projection must match TN_PROJ in assets/site.js.
"""
import json, math, sys
sys.setrecursionlimit(20000)

LON0, LAT0, LON1, LAT1 = 75.6, 13.9, 80.9, 7.7      # view box in degrees
K = 100                                              # pixels per degree of latitude
COS = math.cos(math.radians(10.8))
W, H = round((LON1 - LON0) * K * COS), round((LAT0 - LAT1) * K)

def P(lon, lat):
    return ((lon - LON0) * K * COS, (LAT0 - lat) * K)

def simplify(pts, tol):
    # closed rings: split at the point farthest from the start, simplify both halves
    if len(pts) > 3 and pts[0] == pts[-1]:
        pts = pts[:-1]
        far = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
        a = _simplify(pts[:far + 1], tol)
        b = _simplify(pts[far:] + [pts[0]], tol)
        return a[:-1] + b[:-1]
    return _simplify(pts, tol)

def _simplify(pts, tol):
    if len(pts) < 3: return pts
    def rdp(a, b):
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1e-9
        best, idx = 0, None
        for i in range(a + 1, b):
            x0, y0 = pts[i]
            d = abs(dy * x0 - dx * y0 + x2 * y1 - y2 * x1) / L
            if d > best: best, idx = d, i
        if best > tol and idx is not None:
            return rdp(a, idx)[:-1] + rdp(idx, b)
        return [pts[a], pts[b]]
    return rdp(0, len(pts) - 1)

def rings(geom):
    if geom['type'] == 'Polygon': return geom['coordinates']
    return [r for poly in geom['coordinates'] for r in poly]

def path(geom, tol=0.45, margin=60):
    out = []
    for ring in rings(geom):
        pts = [P(*c[:2]) for c in ring]
        if all(x < -margin or x > W + margin or y < -margin or y > H + margin for x, y in pts): continue
        pts = [(min(max(x, -margin), W + margin), min(max(y, -margin), H + margin)) for x, y in pts]
        pts = simplify(pts, tol)
        if len(pts) < 3: continue
        area = abs(sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts)))) / 2
        if area < 2: continue  # drop specks
        out.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z')
    return ''.join(out)

states = json.load(open(sys.argv[1]))['features']
countries = json.load(open(sys.argv[2]))['features']
def state(name):
    f = next(f for f in states if f['properties'].get('admin') == 'India' and f['properties'].get('name') == name)
    return f['geometry']
tn = path(state('Tamil Nadu'), 0.35)
puducherry = path(state('Puducherry'), 0.3)
neighbours = {n: path(state(n)) for n in ['Kerala', 'Karnataka', 'Andhra Pradesh']}
lanka = path(next(f for f in countries if f['properties'].get('ADMIN') == 'Sri Lanka')['geometry'])

grid = ''
for lon in range(76, 81):
    x = P(lon, 0)[0]; grid += f'<path d="M{x:.1f} 0V{H}"/>'
for lat in range(8, 14):
    y = P(0, lat)[1]; grid += f'<path d="M0 {y:.1f}H{W}"/>'
glabels = ''.join(f'<text x="{P(lon, 0)[0] + 4:.1f}" y="{H - 8}">{lon}°E</text>' for lon in range(76, 81)) + \
          ''.join(f'<text x="6" y="{P(0, lat)[1] - 4:.1f}">{lat}°N</text>' for lat in range(8, 14))

km100 = 100 / 111.32 * K * COS / COS  # 100 km in px along latitude (1° lat ≈ 111 km)
sx, sy = 24, H - 30
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs>
 <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E3EFF4"/><stop offset="1" stop-color="#CFE2EC"/></linearGradient>
 <pattern id="waves" width="28" height="14" patternUnits="userSpaceOnUse"><path d="M0 9c4-3 10-3 14 0s10 3 14 0" fill="none" stroke="#B8D3E1" stroke-width=".8" opacity=".55"/></pattern>
 <linearGradient id="tn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFDF8"/><stop offset=".55" stop-color="#FBF4E6"/><stop offset="1" stop-color="#F6ECD8"/></linearGradient>
 <linearGradient id="ghats" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9DBF8E" stop-opacity=".38"/><stop offset=".22" stop-color="#9DBF8E" stop-opacity=".12"/><stop offset=".4" stop-color="#9DBF8E" stop-opacity="0"/></linearGradient>
 <filter id="lift" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#45283F" flood-opacity=".22"/></filter>
 <filter id="coast" x="-5%" y="-5%" width="110%" height="110%"><feMorphology operator="dilate" radius="3" in="SourceAlpha" result="d"/><feGaussianBlur in="d" stdDeviation="3"/><feComponentTransfer><feFuncA type="linear" slope=".35"/></feComponentTransfer><feFlood flood-color="#ffffff"/><feComposite operator="in" in2="SourceGraphic"/></filter>
</defs>
<rect width="{W}" height="{H}" fill="url(#sea)"/>
<rect width="{W}" height="{H}" fill="url(#waves)"/>
<g fill="none" stroke="#9FBFD0" stroke-width=".6" stroke-dasharray="2 4" opacity=".7">{grid}</g>
<g fill="#ECE6DC" stroke="#CFC4B4" stroke-width="1" stroke-linejoin="round">
 {''.join(f'<path d="{d}"/>' for d in neighbours.values())}
 <path d="{lanka}"/>
</g>
<path d="{tn}" fill="#ffffff" opacity=".9" transform="translate(0 0)" stroke="#ffffff" stroke-width="8" stroke-linejoin="round"/>
<g filter="url(#lift)"><path d="{tn}" fill="url(#tn)"/></g>
<path d="{tn}" fill="url(#ghats)"/>
<path d="{tn}" fill="none" stroke="#45283F" stroke-width="2.2" stroke-linejoin="round"/>
<path d="{puducherry}" fill="#F3E7CE" stroke="#45283F" stroke-width="1"/>
<g font-family="Manrope, Arial, sans-serif" font-weight="700" letter-spacing="2.5" fill="#A89C8C" font-size="11">
 <text x="{P(76.25, 12.55)[0]:.0f}" y="{P(76.25, 12.55)[1]:.0f}">KARNATAKA</text>
 <text x="{P(76.1, 10.15)[0]:.0f}" y="{P(76.1, 10.15)[1]:.0f}" transform="rotate(-62 {P(76.1, 10.15)[0]:.0f} {P(76.1, 10.15)[1]:.0f})">KERALA</text>
 <text x="{P(78.75, 13.68)[0]:.0f}" y="{P(78.75, 13.68)[1]:.0f}">ANDHRA PRADESH</text>
 <text x="{P(80.35, 8.15)[0]:.0f}" y="{P(80.35, 8.15)[1]:.0f}" text-anchor="middle">SRI LANKA</text>
</g>
<g font-family="Georgia, 'Times New Roman', serif" font-style="italic" fill="#6F97AE" font-size="14" letter-spacing="1.5">
 <text x="{P(80.55, 11.6)[0]:.0f}" y="{P(80.55, 11.6)[1]:.0f}" text-anchor="middle" transform="rotate(90 {P(80.55, 11.6)[0]:.0f} {P(80.55, 11.6)[1]:.0f})">Bay of Bengal</text>
 <text x="{P(76.4, 8.35)[0]:.0f}" y="{P(76.4, 8.35)[1]:.0f}" text-anchor="middle">Arabian Sea</text>
 <text x="{P(79.05, 8.62)[0]:.0f}" y="{P(79.05, 8.62)[1]:.0f}" font-size="11" text-anchor="middle">Gulf of Mannar</text>
</g>
<g font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="15" letter-spacing="5" fill="#45283F" fill-opacity=".18">
 <text x="{P(78.75, 9.55)[0]:.0f}" y="{P(78.75, 9.55)[1]:.0f}" text-anchor="middle">TAMIL NADU</text>
</g>
<g font-family="Manrope, Arial, sans-serif" font-size="9" fill="#7C9DB0">{glabels}</g>
<g transform="translate({sx} {sy})" font-family="Manrope, Arial, sans-serif" font-size="10" font-weight="700" fill="#5E4F5A">
 <rect x="0" y="0" width="{km100 / 2:.1f}" height="5" fill="#45283F"/><rect x="{km100 / 2:.1f}" y="0" width="{km100 / 2:.1f}" height="5" fill="#fff" stroke="#45283F" stroke-width="1"/>
 <text x="0" y="17">0</text><text x="{km100:.1f}" y="17" text-anchor="middle">100 km</text>
</g>
<g transform="translate({W - 34} 40)" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="11" fill="#45283F" text-anchor="middle">
 <circle r="16" fill="#fff" fill-opacity=".85" stroke="#CFC4B4"/><path d="M0 -11 L5 4 L0 1 L-5 4Z" fill="#45283F"/><text y="-20">N</text>
</g>
</svg>'''
open('assets/maps/tamil-nadu.svg', 'w').write(svg)
print(f'wrote assets/maps/tamil-nadu.svg {W}x{H}, {len(svg) // 1024} KB')
