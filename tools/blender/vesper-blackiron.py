"""Build Vesper from her own registered photographs into a fresh private folder."""
import argparse
import hashlib
import json
import runpy
import struct
import sys
from pathlib import Path
from tempfile import TemporaryDirectory


SOURCE_PINS = (
    ('tools/blender/references/shared/vesper-front.jpg', '0c949bdde043c11f09aa77cb9026f553d61140877a5ab953c0e7f8784fee3db0'),
    ('tools/blender/references/shared/vesper-left.jpg', 'b27fdc4e08642eae5c3d188f3f40e47fe93a17a967fcae2ff2be9c1d51d519ae'),
    ('tools/blender/references/shared/vesper-rear.jpg', '0f7d57b57ecc4f5e21282c4e82e82f7da016809ff17ed7855c6f801933f39b69'),
    ('tools/blender/references/shared/vesper-head-front.jpg', '21b91c693b8355c1da8067651014152c016f85a0c9bba9339f69e60253566d09'),
    ('tools/blender/references/shared/vesper-head-left.jpg', '66cdb1caa43d3cc34fda805e837c6eb4d1e7506cfb8bd8dfc9016388dee027a1'),
    ('tools/blender/references/shared/vesper-photos.md', 'fe83e78e759b32937d788ae444f582755f14841b875cfb6dccb1b30b817283d8'),
    ('tools/blender/references/shared/CREDITS.md', '29e40e972969876b7210434886bc756f0296499bfd720836a0f9bd57efde2b47'),
)

def digest(data):
    return hashlib.sha256(data).hexdigest()


def contained(root, value):
    path = Path(value)
    path = (root / path if not path.is_absolute() else path).resolve()
    try:
        local = path.relative_to(root)
    except ValueError:
        raise ValueError("Path must remain inside the supplied repository root")
    return path, local


def validate(root, config_path, output):
    # All source/output checks precede importing bpy or creating any output.
    output, local = contained(root, output)
    if len(local.parts) < 2 or local.parts[0] not in (".qa-dist", ".evidence"):
        raise ValueError("Output must be a named private .qa-dist/ or .evidence/ child")
    if output.exists():
        raise ValueError("Output must be a new absent private folder; an existing destination is refused")
    config_path, _ = contained(root, config_path)
    fit = json.loads(config_path.read_text(encoding="utf-8"))
    expected = [{"path": path, "sha256": sha} for path, sha in SOURCE_PINS]
    if fit.get("id") != "vesper" or fit.get("version") != 2:
        raise ValueError("Only the private Vesper costume contract is supported")
    if fit.get("source") != expected[0] or fit.get("provenance") != expected:
        raise ValueError("Source/provenance SHA-256 binding differs from the approved photographs")
    for record in expected:
        source, _ = contained(root, record["path"])
        if not source.is_file() or digest(source.read_bytes()) != record["sha256"]:
            raise ValueError("Source checksum mismatch: " + record["path"])
    if fit.get("costume", {}).get("atlasSize") != [1024, 1024]:
        raise ValueError("Vesper's costume requires a 1024-square atlas")
    return fit, output


def export(root, fit, output):
    # The ordinary crew build and the private review use exactly the same
    # geometry and photo fit. Publish after geometry, textures and manifest
    # are complete, so a failed Blender export leaves the requested name free.
    import bpy
    import numpy as np

    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as temporary:
        stage = Path(temporary) / "model"
        stage.mkdir()
        saved = sys.argv
        try:
            sys.argv = [saved[0], "--", "--root", str(root), "--only", "vesper"]
            runpy.run_path(str(root / "tools/blender/people-crew.py"),
                           init_globals={"private_directories": (stage, Path(temporary) / "editable")},
                           run_name="vesper_crew_fit")
        finally:
            sys.argv = saved
        data = (stage / "vesper.glb").read_bytes()
        if data[:4] != b"glTF" or struct.unpack_from("<II", data, 4) != (2, len(data)):
            raise ValueError("Vesper fit did not produce a complete GLB")
        doc = json.loads(data[20:20+struct.unpack_from("<I", data, 12)[0]])
        materials = sorted({primitive["material"] for mesh in doc["meshes"] for primitive in mesh["primitives"]})
        atlases = {}
        for role in ("color", "surface"):
            path = Path(temporary) / "editable" / ("vesper-" + role + ".png")
            path.replace(stage / path.name)
            atlases[role] = stage / path.name
        def png_samples(path):
            image = bpy.data.images.load(str(path), check_existing=False)
            try:
                image.colorspace_settings.name = 'Non-Color'
                samples = np.empty(image.size[0]*image.size[1]*4, dtype=np.float32)
                image.pixels.foreach_get(samples)
                return (samples.reshape(-1,4)[:,:3]*255).round().astype(np.int16)
            finally:
                bpy.data.images.remove(image)
        rgb, surface = (png_samples(atlases[role]) for role in ("color","surface"))
        red = (rgb[:,0] > rgb[:,1]*1.45) & (rgb[:,0] > rgb[:,2]*1.5) & (rgb[:,0] > 38)
        steel = (surface[:,2] > 100) & (rgb.max(1) < 160)
        counts = {"blackenedSteel": int(steel.sum()), "darkRed": int(red.sum())}
        if min(counts.values()) < 100:
            raise ValueError("The fitted atlas has insufficient dark red cloth or blackened metal")
        manifest = {"id":"vesper", "source":fit["source"], "provenance":fit["provenance"],
                    "recipe":"tools/blender/people-crew.py", "modelSha256":digest(data), "modelBytes":len(data),
                    "costume":{name:{"materialIndices":materials, "texels":count} for name,count in counts.items()},
                    "atlasHashes":{role:digest(path.read_bytes()) for role,path in atlases.items()}}
        (stage / "manifest.json").write_text(json.dumps(manifest,indent=2)+"\n", encoding="utf-8")
        if output.exists():
            raise ValueError("Private output must remain absent until the completed fit is ready")
        stage.rename(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", required=True)
    parser.add_argument("--fit-config", required=True)
    parser.add_argument("--output-dir", required=True)
    parser.add_argument("--paths-only", action="store_true")
    parser.add_argument("--validate-sources", action="store_true")
    arguments = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    args = parser.parse_args(arguments)
    root = Path(args.root).resolve()
    fit, output = validate(root, args.fit_config, args.output_dir)
    if args.paths_only:
        print(json.dumps({"model": str(output / "vesper.glb"), "manifest": str(output / "manifest.json")}))
    elif args.validate_sources:
        print(json.dumps({"id": fit["id"], "source": fit["source"], "provenance": fit["provenance"], "valid": True}))
    else:
        export(root, fit, output)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError) as error:
        print("VESPER_PRIVATE_REJECT: " + str(error), file=sys.stderr)
        raise SystemExit(1)
