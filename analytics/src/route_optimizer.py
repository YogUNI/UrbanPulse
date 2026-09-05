import numpy as np
from config import EARTH_RADIUS_KM

def haversine(lat1, lon1, lat2, lon2):
    """Calculate great-circle distance between two GPS coordinates in kilometers."""
    dlat = np.radians(lat2 - lat1)
    dlon = np.radians(lon2 - lon1)
    a = np.sin(dlat / 2.0)**2 + np.cos(np.radians(lat1)) * np.cos(np.radians(lat2)) * np.sin(dlon / 2.0)**2
    c = 2.0 * np.arcsin(np.sqrt(a))
    return EARTH_RADIUS_KM * c

def calculate_route_distance(route, dist_matrix):
    """Calculate total travel distance of an ordered route."""
    total = 0.0
    for i in range(len(route) - 1):
        total += dist_matrix[route[i]][route[i + 1]]
    return total

def two_opt_optimize(route, dist_matrix, max_iterations=50):
    """
    2-Opt heuristic optimization to untangle crossing paths in the route.
    """
    best_route = list(route)
    best_dist = calculate_route_distance(best_route, dist_matrix)
    improved = True
    iterations = 0

    while improved and iterations < max_iterations:
        improved = False
        iterations += 1
        # Keep start point (index 0) fixed
        for i in range(1, len(best_route) - 2):
            for j in range(i + 1, len(best_route)):
                if j - i == 1:
                    continue
                new_route = best_route[:i] + best_route[i:j][::-1] + best_route[j:]
                new_dist = calculate_route_distance(new_route, dist_matrix)
                if new_dist < best_dist - 1e-4:
                    best_route = new_route
                    best_dist = new_dist
                    improved = True
                    break
            if improved:
                break

    return best_route, best_dist

def optimize_officer_route(start_location: dict, stops: list, avg_speed_kmh: float = 30.0, work_mins_per_stop: int = 25):
    """
    Optimizes the itinerary for a field officer handling multiple incident locations.
    
    Parameters:
        start_location: {'lat': float, 'lng': float, 'name': str}
        stops: List of {'id': str, 'title': str, 'lat': float, 'lng': float, 'category': str}
        avg_speed_kmh: Average urban travel speed in km/h.
        work_mins_per_stop: Estimated resolution inspection time per incident.
        
    Returns:
        dict: Ordered stops, total distance, travel time, work time, and cumulative ETAs.
    """
    if not stops or len(stops) == 0:
        return {
            "ordered_itinerary": [],
            "total_distance_km": 0.0,
            "total_travel_time_minutes": 0,
            "total_work_time_minutes": 0,
            "total_duration_minutes": 0,
            "message": "No stops provided for route optimization."
        }

    # All nodes: index 0 is start_location, index 1..N are stops
    all_nodes = [{
        "id": "START",
        "title": start_location.get("name", "Posko / Lokasi Petugas"),
        "lat": float(start_location["lat"]),
        "lng": float(start_location["lng"]),
        "type": "origin"
    }] + [
        {
            "id": str(s.get("id", idx + 1)),
            "title": s.get("title", f"Titik Laporan #{idx + 1}"),
            "lat": float(s["lat"]),
            "lng": float(s["lng"]),
            "category": s.get("category", "Umum"),
            "type": "incident"
        }
        for idx, s in enumerate(stops)
    ]

    n = len(all_nodes)
    dist_matrix = np.zeros((n, n), dtype=float)

    for i in range(n):
        for j in range(n):
            if i != j:
                dist_matrix[i][j] = haversine(
                    all_nodes[i]["lat"], all_nodes[i]["lng"],
                    all_nodes[j]["lat"], all_nodes[j]["lng"]
                )

    # 1. Greedy Nearest-Neighbor Initialization
    unvisited = set(range(1, n))
    current = 0
    greedy_route = [0]

    while unvisited:
        next_node = min(unvisited, key=lambda node: dist_matrix[current][node])
        greedy_route.append(next_node)
        unvisited.remove(next_node)
        current = next_node

    # 2. 2-Opt Local Search Refinement
    if len(greedy_route) > 3:
        optimized_indices, total_distance = two_opt_optimize(greedy_route, dist_matrix)
    else:
        optimized_indices = greedy_route
        total_distance = calculate_route_distance(optimized_indices, dist_matrix)

    # 3. Compute Leg Distances & ETAs
    ordered_itinerary = []
    cumulative_dist = 0.0
    cumulative_time_mins = 0.0

    for step_num, node_idx in enumerate(optimized_indices):
        node = all_nodes[node_idx]
        leg_dist = 0.0
        leg_travel_mins = 0.0

        if step_num > 0:
            prev_idx = optimized_indices[step_num - 1]
            leg_dist = dist_matrix[prev_idx][node_idx]
            cumulative_dist += leg_dist
            leg_travel_mins = (leg_dist / avg_speed_kmh) * 60.0
            cumulative_time_mins += leg_travel_mins

        est_arrival_min = round(cumulative_time_mins)
        # Add handling time for incidents
        if node["type"] == "incident":
            cumulative_time_mins += work_mins_per_stop

        ordered_itinerary.append({
            "step": step_num + 1,
            "id": node["id"],
            "title": node["title"],
            "location": {"lat": round(node["lat"], 6), "lng": round(node["lng"], 6)},
            "type": node["type"],
            "leg_distance_km": round(leg_dist, 2),
            "cumulative_distance_km": round(cumulative_dist, 2),
            "eta_minutes_from_start": est_arrival_min
        })

    travel_time_total = round((cumulative_dist / avg_speed_kmh) * 60.0)
    work_time_total = len(stops) * work_mins_per_stop

    return {
        "ordered_itinerary": ordered_itinerary,
        "total_stops": len(stops),
        "total_distance_km": round(total_distance, 2),
        "total_travel_time_minutes": travel_time_total,
        "total_work_time_minutes": work_time_total,
        "total_estimated_duration_minutes": travel_time_total + work_time_total,
        "optimization_algorithm": "Greedy Nearest Neighbor + 2-Opt Local Search"
    }
