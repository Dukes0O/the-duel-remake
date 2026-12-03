"""Locate Blender donors exported from the game's vehicle builders."""

CLASSICS = {'falcone_f42', 'stuttgart_959s'}
UNLOCKS = {'banshee_muscle', 'dusthawk_rally', 'titan_monster', 'viper_proto'}


def require_export(path):
    if not path.is_file():
        command = 'assets:unlocks' if path.parent.name == 'unlocks' else 'assets:export'
        raise FileNotFoundError(f'Missing Blender donor {path}. Run npm run {command} from the project root.')
    return path


def vehicle_donor(root, car):
    if car in CLASSICS or car in UNLOCKS:
        family = 'classics' if car in CLASSICS else 'unlocks'
        return require_export(root / 'art-build/vehicle-exports' / family / f'{car}.glb')
    return root / 'public/assets/models/unlocks' / f'{car}.glb'
