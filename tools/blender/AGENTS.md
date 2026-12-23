# Blender asset generation

- Use existing `cq_blender.py` helpers and the family-specific `build_*.py` or view extractors; examine coordinate conventions, model IDs, palette, output format and generator usage before changing geometry.
- Export only affected models/views into their owning source locations. Verify output in the Asset Lab and follow [visual audit](../../docs/ASSET-LAB-AUDIT.md); retain source and regression evidence. Do not hand-edit derived mesh output where regeneration is intended.
