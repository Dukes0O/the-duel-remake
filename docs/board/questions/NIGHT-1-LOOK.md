# NIGHT-1-LOOK: retain the modelling inputs

The eight generated JPEG crops are inputs to `tools/blender/night-1.py`, not browser captures.
The hygiene check treats every JPEG outside public or the review-sheet list as disposable evidence.
Removing these inputs would make the two GLBs impossible to reproduce from their recipe.

Options: keep the inputs beside the recipe with an exact-name hygiene exception; put unused copies in public;
or discard the inputs and lose reproducibility. Pick: retain them under `tools/blender/references/night-1`
and allow only the eight named source files. This follows the small-input recipe rule and avoids adding unused
downloads to public. No raw screenshot, video or report is exempted. Claude reviews this placement exception
under rule 18; the existing raw-evidence assertions and size limits remain unchanged.
