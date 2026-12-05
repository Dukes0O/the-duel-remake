import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createRiggedFighterFigures} from '../src/rigged-fighter.js';

// Asset structure and observable rendering behavior only. Likeness, matched
// fidelity rounds and measured frame cost require the separate visual review.
const CREW = ['rook', 'nell', 'jax', 'odessa', 'cinder', 'dune', 'wren', 'tusk'];
// Exported POSITION counts on integration before the connected-body repair (near, far).
const vertexBudget = {rook:[4511,1654], nell:[3961,1620], jax:[4160,1591], odessa:[3537,1536],
  cinder:[3674,1520], dune:[3448,1452], wren:[4151,1673], tusk:[4294,1740]};
// The jointed file must fit in the storage it replaces.
const byteBudget = {rook:1809328, nell:1787092, jax:1836812, odessa:1777472,
  cinder:1783380, dune:1855404, wren:1770920, tusk:1931372};
// Fixed front-mask contact grid measured before the round 3 repair (ed45f6fa0).
// Each side samples every 2 cm from 5 cm below its armpit to the hand tip.
// Rows with photographed air within 8 mm of the seam are excluded. Round 4
// retains the original three columns and extends outboard to 20 mm in 4 mm steps.
// This reference never derives from the mesh under test.
const ARM_CONTACT = {
  rook: [[[-0.1774,1.26959],[-0.1774,1.24959],[-0.1774,1.22959],[-0.1774,1.20959],[-0.1774,1.18959],[-0.1774,1.16959],[-0.1774,1.14959],[-0.1774,1.12959],[-0.21474,0.88959],[-0.21474,0.86959],[-0.21474,0.84959],[-0.21474,0.82959],[-0.21474,0.80959],[-0.21474,0.78959],[-0.21474,0.76959]],[[0.19296,1.26959],[0.19296,1.24959],[0.19296,1.22959],[0.19296,1.20959],[0.19296,1.18959],[0.19296,1.16959],[0.19296,1.14959],[0.19296,1.12959],[0.19296,1.10959],[0.19296,1.08959],[0.19296,1.06959],[0.19296,1.04959],[0.19296,1.02959],[0.19296,1.00959],[0.19296,0.98959],[0.19296,0.96959],[0.19296,0.94959],[0.19296,0.92959],[0.19296,0.90959],[0.19296,0.88959],[0.19296,0.86959],[0.19296,0.84959],[0.19296,0.82959],[0.19296,0.80959],[0.19296,0.78959],[0.19296,0.76959]]],
  nell: [[[-0.13586,1.19693],[-0.13586,1.17693],[-0.13586,1.15693],[-0.13586,1.13693],[-0.13586,1.11693],[-0.13586,1.09693],[-0.13586,1.07693],[-0.13586,1.05693],[-0.13586,1.03693],[-0.13586,1.01693],[-0.13586,0.99693],[-0.13586,0.97693],[-0.13586,0.95693],[-0.13586,0.93693],[-0.13586,0.91693],[-0.13586,0.89693],[-0.13586,0.87693],[-0.13586,0.85693],[-0.13586,0.83693],[-0.13586,0.81693],[-0.13586,0.79693],[-0.13586,0.77693],[-0.13586,0.75693],[-0.13586,0.73693]],[[0.13586,1.19693],[0.13586,1.17693],[0.13586,1.15693],[0.13586,1.13693],[0.13586,1.11693],[0.13586,1.09693],[0.13586,1.07693],[0.13586,1.05693],[0.13586,1.03693],[0.13586,1.01693],[0.13586,0.99693],[0.13586,0.97693],[0.13586,0.95693],[0.13586,0.93693],[0.13586,0.91693],[0.13586,0.89693],[0.13586,0.87693],[0.13586,0.85693],[0.13586,0.83693],[0.13586,0.81693],[0.13586,0.79693],[0.13586,0.77693],[0.13586,0.75693],[0.13586,0.73693]]],
  jax: [[[-0.1566,1.29227],[-0.1566,1.27227],[-0.1566,1.25227],[-0.1566,1.23227],[-0.1566,1.21227],[-0.1566,1.19227],[-0.1566,1.17227],[-0.1566,1.15227],[-0.1566,1.13227],[-0.1566,1.11227],[-0.1566,1.09227],[-0.1566,1.07227],[-0.1566,1.05227],[-0.1566,1.03227],[-0.1566,1.01227],[-0.1566,0.99227],[-0.1566,0.97227],[-0.1566,0.95227],[-0.1566,0.93227],[-0.1566,0.91227],[-0.1566,0.89227],[-0.1566,0.87227],[-0.1566,0.85227],[-0.1566,0.83227],[-0.1566,0.81227],[-0.1566,0.79227]],[[0.22371,1.29227],[0.22371,1.27227],[0.22371,1.25227],[0.22371,1.23227],[0.22371,1.21227],[0.22371,1.19227],[0.22371,1.17227],[0.22371,1.15227],[0.22371,1.13227],[0.22371,1.11227],[0.22371,1.09227],[0.22371,1.07227],[0.22371,1.05227],[0.22371,1.03227],[0.22371,1.01227],[0.22371,0.99227],[0.22371,0.97227],[0.22371,0.95227],[0.22371,0.93227],[0.22371,0.91227],[0.22371,0.89227],[0.22371,0.87227],[0.22371,0.85227],[0.22371,0.83227],[0.22371,0.81227],[0.22371,0.79227]]],
  odessa: [[[-0.1511,1.22662],[-0.1511,1.20662],[-0.1511,1.18662],[-0.1511,1.16662],[-0.1511,1.14662],[-0.1511,1.12662],[-0.1511,1.10662],[-0.1511,1.08662],[-0.1511,1.06662],[-0.1511,1.04662],[-0.1511,1.02662],[-0.1511,1.00662],[-0.1511,0.98662],[-0.1511,0.96662],[-0.1511,0.94662],[-0.1511,0.92662],[-0.1511,0.90662],[-0.1511,0.88662],[-0.1511,0.86662],[-0.1511,0.84662],[-0.1511,0.82662],[-0.1511,0.80662],[-0.1511,0.78662],[-0.1511,0.76662],[-0.1511,0.74662]],[[0.16035,1.22662],[0.16035,1.20662],[0.16035,1.18662],[0.16035,1.16662],[0.16035,1.14662],[0.16035,1.12662],[0.16035,1.10662],[0.16035,1.08662],[0.16035,1.06662],[0.16035,1.04662],[0.16035,1.02662],[0.16035,1.00662],[0.16035,0.98662],[0.16035,0.96662],[0.16035,0.94662],[0.16035,0.92662],[0.16035,0.90662],[0.16035,0.88662],[0.16035,0.86662],[0.16035,0.84662],[0.16035,0.82662],[0.16035,0.80662],[0.16035,0.78662]]],
  cinder: [[[-0.15102,1.21917],[-0.15102,1.19917],[-0.15102,1.17917],[-0.15102,1.15917],[-0.15102,1.13917],[-0.15102,1.11917],[-0.15102,1.09917],[-0.15102,1.07917],[-0.15102,1.05917],[-0.15102,1.03917],[-0.15102,1.01917],[-0.15102,0.99917],[-0.15102,0.97917],[-0.15102,0.95917],[-0.15102,0.93917],[-0.15102,0.91917],[-0.15102,0.89917],[-0.15102,0.87917],[-0.15102,0.85917],[-0.15102,0.83917],[-0.15102,0.81917],[-0.15102,0.79917],[-0.15102,0.77917],[-0.15102,0.75917],[-0.15102,0.73917]],[[0.15102,1.21917],[0.15102,1.19917],[0.15102,1.17917],[0.15102,1.15917],[0.15102,1.13917],[0.15102,1.11917],[0.15102,1.09917],[0.15102,1.07917],[0.15102,1.05917],[0.15102,1.03917],[0.15102,1.01917],[0.15102,0.99917],[0.15102,0.97917],[0.15102,0.95917],[0.15102,0.93917],[0.15102,0.91917],[0.15102,0.89917],[0.15102,0.87917],[0.15102,0.85917],[0.15102,0.83917],[0.15102,0.81917],[0.15102,0.79917],[0.15102,0.77917],[0.15102,0.75917],[0.15102,0.73917]]],
  dune: [[[-0.15778,1.28336],[-0.15778,1.26336],[-0.15778,1.24336],[-0.15778,1.22336],[-0.15778,1.20336],[-0.15778,1.18336],[-0.15778,1.16336],[-0.15778,1.14336],[-0.15778,1.12336],[-0.15778,1.10336],[-0.15778,1.08336],[-0.15778,1.06336],[-0.15778,1.04336],[-0.15778,1.02336],[-0.15778,1.00336],[-0.15778,0.98336],[-0.15778,0.96336],[-0.15778,0.94336],[-0.15778,0.92336],[-0.15778,0.90336],[-0.15778,0.88336],[-0.15778,0.86336],[-0.15778,0.84336],[-0.15778,0.82336],[-0.15778,0.80336],[-0.15778,0.78336]],[[0.15778,1.28336],[0.15778,1.26336],[0.15778,1.24336],[0.15778,1.22336],[0.15778,1.20336],[0.15778,1.18336],[0.15778,1.16336],[0.15778,1.14336],[0.15778,1.12336],[0.15778,1.10336],[0.15778,1.08336],[0.15778,1.06336],[0.15778,1.04336],[0.15778,1.02336],[0.15778,1.00336],[0.15778,0.98336],[0.15778,0.96336],[0.15778,0.94336],[0.15778,0.92336],[0.15778,0.90336],[0.15778,0.88336],[0.15778,0.86336],[0.15778,0.84336],[0.15778,0.82336],[0.15778,0.80336],[0.15778,0.78336]]],
  wren: [[[-0.13892,1.14072],[-0.13892,1.12072],[-0.13892,1.10072],[-0.13892,1.08072],[-0.13892,1.06072],[-0.13892,1.04072],[-0.15026,0.90072],[-0.15026,0.88072],[-0.15026,0.86072],[-0.15026,0.84072],[-0.15026,0.82072],[-0.15026,0.80072],[-0.15026,0.78072],[-0.15026,0.76072],[-0.15026,0.74072],[-0.15026,0.72072],[-0.15026,0.70072]],[[0.13608,1.14072],[0.13608,1.12072],[0.13608,1.10072],[0.13608,1.08072],[0.13608,1.06072],[0.13608,1.04072],[0.14459,0.92072],[0.14459,0.90072],[0.14459,0.88072],[0.14459,0.86072],[0.14459,0.84072],[0.14459,0.82072],[0.14459,0.80072],[0.14459,0.78072],[0.14459,0.76072],[0.14459,0.74072],[0.14459,0.72072],[0.14459,0.70072]]],
  tusk: [[[-0.19873,1.35059],[-0.19873,1.33059],[-0.19873,1.31059],[-0.19873,1.29059],[-0.23974,0.95059],[-0.23974,0.93059],[-0.23974,0.91059],[-0.23974,0.89059],[-0.23974,0.87059],[-0.23974,0.85059],[-0.23974,0.83059],[-0.23974,0.81059]],[[0.21766,1.35059],[0.21766,1.33059],[0.21766,1.31059],[0.21766,1.29059],[0.21766,1.27059],[0.21766,1.25059],[0.21766,1.23059],[0.21766,1.21059],[0.21766,1.19059],[0.21766,1.17059],[0.21766,1.15059],[0.25551,1.01059],[0.25551,0.99059],[0.25551,0.97059],[0.25551,0.95059],[0.25551,0.93059],[0.25551,0.91059],[0.25551,0.89059],[0.25551,0.87059],[0.25551,0.85059],[0.25551,0.83059],[0.25551,0.81059]]],
};
// Original photographic masks, frozen before round 4; studio threshold 26,
// majority filter and outside flood, including arm and leg air seeds. No GLB input.
const FRONT_MASK = {
  "rook": {
    "height": 1.83,
    "sole": 650,
    "scale": 0.0031122448979591837,
    "centre": 112,
    "rows": 653,
    "cols": 215,
    "sourceSha256": "af27e7925f95972c5ec842f5573640f2b8d36aece5429c0357325f7c28078058",
    "mask": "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"
  },
  "nell": {
    "height": 1.73,
    "sole": 650,
    "scale": 0.003019197207678883,
    "centre": 100,
    "rows": 653,
    "cols": 191,
    "sourceSha256": "af27e7925f95972c5ec842f5573640f2b8d36aece5429c0357325f7c28078058",
    "mask": "eNrt3dt22zAMRNGZ///pPjZJbaeWSQAjnnlLk2Vt0SBEXexKhBBCCCGEEEIIIYQQQgghhBBCCCGEEEIIIYQQQgghhBBCCLkUO4zr7z85C/8XbH/7cf6ofwHbYfonSbaP1/uXhPOH74ez/fCp/SNH3+8kVz5uD3wxcjR/xltg+Jn6AX4fPPo0Hvhnlj4Tl6Z/Kt/hfLfzk+vn66VY6ieR73C+4X/E55QFPnxWbhx4OXDF8E9ecdJ06PmcbHGydeDwp89dbi2m8gW/zS8l86Vov5S8A4Lf6IffyBf8Rn82X0r2S9F+KXoHFOzX1MAf71c6f+wuhPMVXTvxfN1bP9t/xIon/oNb8SeL6dd5nK2f4z/yCvMUP3dXMvn3uLNYvidft/cxv/yd+La9T/nllfRo7BbwXV3tH/N/fPwC/lu9ZsVjkH3Fk8nXHn7EkWrAEThbn85n+G83dRsaZ6Tf0Xw71u/9icZv3AGXJRq/we/ihPOdrXe2fqXfTvbb0f5svuH3+Q3/TL6z9fAd7Tf8Rn823/BP5ht+Kt/w4cOHDx8+fPgH8FlxwodP5zmS73C+4cOv59vRfvjwna2HDx/+SXzDhw8fPnz4OX748K/yDR8+fPjwU/VX/PDhX+Xb0f5svuH3+Q0f/kW/4ff5Db+Pb0f74cO/yrej/fDhX90DO9rvbL+z/fAb+YYPH36iP5tv+PDP5Dua72i+4VM78OHT9eHDh3+bvsmSB/56P3z4d+fTeeBzsgUfPnz6JmsG+PDhn8Y3/D6+He2H38g3fPhX/dl8w4d/KJ/OQ99nxQYfPitO+PDpPPAp/QsLTsHv46d81Q38gWfqId80lM1/+Xfz/f/+drj/JV/T+a9r/8u/3IAf8AV/Ufxflpw/+RqvV9Do35CvJwerlO9F/fkH4Xxl8R/7M/rOQ/7M0/j/fIwzjf/MH6LXk79M4T8e/hj9Y//nWyzCv1w5f7LJMv2DpfOCTRbq/1m8ZQ3+9x2YxL/wLdIrZu4q//vfQb5m5jbwtWrgmvha0/XVxdc6vtr4WrNN+B18wR/AVxdf4Xydy195up89+ErmSx18r53/kY1TbXxF85e8jJL50gi+evQH83UjvuB38hXGX/FS8M/kCz58+PfoPIri+3i+4CfXjrIHv5MvjfJ36I/lj6idy/4RM/dUvqbwV10i6OIvOly6zb+k5zXyBV/wk4pf8PuqR2tzPF+N+nc2vmII+vS35SuBr4F8F/MNv6/0G/m+K1/n8A3/yLmbXTz7a/A0vuEfxjd8+GF8r3odw4efxRf8ofz5nbNqIOCn8BducjRf0XzBvwt/Yukru/HAD+E3PA8GH/7G2RbO11y+4M+eufBD+Ia//OTag/kuHw348GPmLvyT+M5u/PBvxKfvw0/hG35K44EP/0Z8wQ+5zDPyziJ8+HE3Vwx//ds9lt9yvX3snbniRU/PhYviUh3LX188td9Cvl7vQn063+v5pf99wP35ldXjdr7gNzb+eXwlz9zKJTP8ikVs8TQzfPhXNzVyuT+Rv6dJzLs1t+NF666T7HjRRdc4tWUzZXrt2UwR/rctjXrRG/Ibah/+Vr7hr+nQs/mGX/SW1h3cx9zVhd9ZPbuW4fA39jj4nWvbQr7KT7bKFm3zzxVfbWtPRSqaL1X5h43JLfnhxVM7+HXFM21M3tvUvDHp5wv+rfilzxzU6U/m9x9z9xy3IviGP5LvAL7hH8EX/LvxBb/zCJN9pl7nr37EOGLBCf90vqOn7rkL5vvyI2o/m2/4B/Dt6JPFbL6j+fsePYD/sX549ezjO7v1OLv1DDhmbeAX6yePvt0xdSv1njpz936ucPeDhO7lezR/+0cWmwe/hD+xI29frGn/B14HvLma+94quzThd5Z+ON/wpy+p5l3UL1y0EfI0fwAQ/OdG"
  },
  "jax": {
    "height": 1.86,
    "sole": 650,
    "scale": 0.003195876288659794,
    "centre": 109,
    "rows": 653,
    "cols": 208,
    "sourceSha256": "af27e7925f95972c5ec842f5573640f2b8d36aece5429c0357325f7c28078058",
    "mask": "eNrt3Uly4zAQRNHK+1+6t25b7qYo1JT8uVYI8YiREAVGEEIIIYQQQgghhBBCCCGEEEIIIYQQQgghhBBCCCGEEEIIWRRJXhojj75kOeObZjVIr4NnNEdmHFlhNoJ0MWacHSK9FTMOHjylHplxZMaRGWc2CM9skMxAMgPhmQ0y88jLIzyTPcKDZwUHz3CPzDh48FRy8MAp5MiMMw2Ex92jYR7WB8w/eLj9Md4OYX8HDx72q0w9zKd46D4toMAzWRThBQorUAQemlvlAGfG4edgNqyqOWzIT+dMAklWIMkKpIMx4wwASU4gnY8ZpxOkpJhxmkDKjJemHqT8eGkqQfLywJndfbw0bmNbBchu8nGbSxVMPpM1RSKVxkuTLVJLzDhZIjXGjHNepP5YYU6CNCZmnCMiyQokeYHMPMIz2SN5gcw8khcIDyA8VBCeJSDhwVPnkbxA8gJJXiAzj7w8woOnziM8eOg+ePCw3GE5SgUxILA+wHMKJDx48ODZwsGDZ6xH8gLhwYPnPsjMIzx4CkF48BR6hGcySHgme4QHT51HePAAwkODw9MCkhnIzCNZgYRnskdeHnl55OURHjx0Hzx48ABiArLg/A4y88jKI1l5hAcPnid6Ag/tDc9ZkMxAeGhwePDgwYMHDx48ePBwh4oHDx48eJhP8eDBw/iGBw8ePHjwuHp4RAQPHjx48LR4Ag8ePIwHePDgwcN6h/rBc8oj6gcP4xse139w48FT6+GEiuGeoH7w4MGDh/EaDx7GAzx48OBh/sFz3sMZscM5ePBUcuw8bi9ksfPYvdCIN07hqeTwytDZHLcXIvM+8dmcHaB4LCe8NAs8gYfmhofmdssTeIauqp3GA3l55OWRo8dnPtUuz8UtXk+P8Azz/P0xI4/wTASta27XPIEHD573QaYe4VkwAbl5As/sDsQMRIOr8iwCXb9FdRixFz5m+SwPj1lO9/DcKKBij92To37PWto9bBl4aHB48PBwPJ4GEB5WpHie4eG/gHjY48Fj63naJqnw4MFz1yM8o0F48ODBY+qRvEB48OC57RGe0aCUgnw8VdVeWj0FoHJPsqi4uaWDOjyZpCZPOSi7kGKP8ODZ6xGes6BSz9lSe/vP+VILGtw/D5Sq8UR+D41ST+RyDpT5rQ9W3dGVeH4c65QHSjs876Unfwc76zTAH38sjZoHKpI8vw76yaDI91SeBhn5nnDwxLUR4PU5l3Wc9zxxpzl/VEuRBYp7+XSjdp7nw26U3OBueoaO1/M9SvZ8PGrnFdQCSiwoOkBjPTFsvP7YE26emOWJA3HzhJvnXVGM96TPeZoMWuGZMVzjwbNp/XZzj3nW4IkHDx48G8brHRNqAye1UDyVnhW3P7n3kA2c3DLHegLP5W8PPB+D8Fz/djyNTWLkgBB4+kB4Hu2JgetrN4/wtHWgbI/w4GH+2bPAbvdsul0oBwnP6A40YnkgPKwPlm4gPNHD/SkePHhM1zvZJQSeztlu2tM7+aWsqp4HeoRntkduHpV59ly2upaNZ/jUMGZAiGWeGDIxVG3JL7ts/yutaGEVXp7w8tRxtKmI0muHZ3RfndF7atY7ePpBZh49yaN9AxyexZ6FC4Q51bNweS0vT/v+QSVHsayCRmwjuXmEZ/h+bxkHD551P8/NuWx1v2cVFbPq97kneiiHcijnGeWEWzlVU7eZZ1R7W+LR5RR5VKOp86iGU3pWvZsn9Zi5Fo/waLRHeB7tCStP2fbB/SKrNdkzULEl+yK2cBJBPZy8FX2bJ+d4YvV5UkCdnoSznFs5CcX3cqKn/0T0go5+ZWSn7BY1ytJ6PQn5PX8AmBIl0g=="
  },
  "odessa": {
    "height": 1.77,
    "sole": 650,
    "scale": 0.003083623693379791,
    "centre": 114,
    "rows": 653,
    "cols": 205,
    "sourceSha256": "af27e7925f95972c5ec842f5573640f2b8d36aece5429c0357325f7c28078058",
    "mask": "eNrt3dtu2zAQhOGd93/pomhz0SNsa0nODv+5CxDI+sIzKTlVhBBCCCGEEEIIIYQQQgghhBBCCCGEEEIIIYQQQgghhBBCCCGEEEIIuThSEOV7kixfml9/mmr5cf+//jQY81uiMIrCKMmShVGSRUGUWRgpRqNXkmQZotGNGCVZBmgUg9GbSbIoyWKsURLmIw8VDQxdQIhG12LKefNWUZj3a5diNN6YAkM1c+wBfDEfjJZBJWOL+XAeE4WpHMyXJme+7Nj+k2b/eozxkelZrJqOGlKVg6kcjFnzfyQy68selU9O75wya7YeOqMwF+9oxk/QwFDNwMw9OQNTtBn65i0Y61VABS1p6oNzJ1fMyxXu53Lbujt7tfmU+wtpf7ySlfEA/Wu75iEWBZXLIA2PnI+f1ORIeBQYDZhi3QzGddmcddrEQaCrBYwtRkkWN03QEycdzzUpQ+HBUX+SLOc4CtJIORqtTBBlq0d7EkTZwpFiNNqdJMtCjZSjERhPjZSjkXI0Uo5GCtKAMdUIjCdGCtIkYQTGVJOEkYI0SRgpSJOEkYI0SRiB8cRIQZokjMCYasBQz24sGoGhYCiYTRgpRyMwnhiBoZpRNGAyNEkYgQGzXpOEkYI0YMCAAQMGzCqMvJNkeU8j5XCkII2CNALjqREYT43AeGoUhBEYU40oGjB0Z++ONFGYqPlM2iIga60ZtQvABo3tzlklWYqCAXM9JmuzGQwYL43AgAFzLSZqnQkGDFszYCI0YEwxAgNmvQYMmPUYgQEDBgwYMGDuwwgMGDBgwIABcx9GMRgNS5IFDBgwYEIwisIoCqMojKIwugAjMNQyMDSZAIwUpAEDBgwY+mYwYCgYMMyaKZqrejMwYMCAAcM4w0oTzGyMwIABQ2/GDADM0okmR+euFh7R8sXwXCOYDZasNxv45xO2lrC3tLK+dSbsu9oqyRL2BcdhX6RfSZYK+x/0FYWpJAsYMBssFUQx1FQKpp5RrDTVkCiMDydKAya6mtGfgbkJIzC28zMwYGgzt3bN/7nDIIwG/metazC7T54qCPP8QmBcMWrACMzfbgTMa5jtTWZZDzASIzBrOrOFmLoQowGYOlEw6yY0B9o/GDA3tBkw/74NMGCWd2anMdWLKTBeJxp2mArCPLqRHkw1YgIKJgtTnZiywFQIpjoxddjytf1xGFOdERgw+RhFYUw05TTQgLHGCIxpB0DXDOaGaubR/sGAATO9awYDZhCmwHiuACwwAgPGW5OEqQrqzQwxFYWprnsYfQwAZrEFDBgwF2MExnScScI0TqnAhGFk2GTAgFk//o/um5d2JWDiMHUcU2DAgAHj1DdP3jlfdtADBsyKJgMGzJ2YyYeapjMAMAUGDJjHNzAVU2BMj5t9MdX1+WDAbMDUREw5Y6rt4w0sWZg6WM+OYxp7gDqPkXHBNGlMLC31w8XScSM2lo4uIAkjH4yCMKf2mk2bvw1GQZiTRxpgXA+bojAC43oMCOYSTIEJ2TXrPW2ynGdO3QPs3Gqy3Whq3bY22J59+1rHV2eNVzu7bj5xtVWcnmvVastrmpZLff1GrU6L5qVLrLdsxJy3gDmlacFoCkbbitekaGwwFYWpizA1qQfYgakcTBWYY5iagalhmOq4kQGYvddYrGm4RoEBA2YoRlv/HmBWDN8248za6UwURmAOYpS0BLBZNYOxrWYFZuA4U2Bm1zKfuRkYU0zPgDdhzATDXjOYmzECwzEgmN0Yn5PzWRgenjNtNFuea47CjHrebMxTTWBs61mHRUFNZhOm5zYcLG3vnBiUTN/7O4dfBKrWl5HGYDZf6njBjMHs/rssw5wo5JMjjEc16/7skxqB2XtFSgbMsGpmcMnNuzImq5oVH3tyTbPiM20eb17yVypCCHkl3wA1ef/F"
  },
  "cinder": {
    "height": 1.76,
    "sole": 650,
    "scale": 0.0029042904290429044,
    "centre": 111,
    "rows": 653,
    "cols": 216,
    "sourceSha256": "34e1a95a7b1a7984e2ba00db55740a3dc437b48174b521513dd4d673932b80a9",
    "mask": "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"
  },
  "dune": {
    "height": 1.85,
    "sole": 652,
    "scale": 0.003093645484949833,
    "centre": 117,
    "rows": 655,
    "cols": 211,
    "sourceSha256": "34e1a95a7b1a7984e2ba00db55740a3dc437b48174b521513dd4d673932b80a9",
    "mask": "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"
  },
  "wren": {
    "height": 1.65,
    "sole": 652,
    "scale": 0.0028350515463917525,
    "centre": 104,
    "rows": 655,
    "cols": 187,
    "sourceSha256": "34e1a95a7b1a7984e2ba00db55740a3dc437b48174b521513dd4d673932b80a9",
    "mask": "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"
  },
  "tusk": {
    "height": 1.94,
    "sole": 652,
    "scale": 0.003154471544715447,
    "centre": 141,
    "rows": 655,
    "cols": 266,
    "sourceSha256": "34e1a95a7b1a7984e2ba00db55740a3dc437b48174b521513dd4d673932b80a9",
    "mask": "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"
  }
};

const CLIPS = ['idle', 'walk', 'sprint', 'jump', 'knockdown', 'get-up',
  'aim', 'fire', 'reload', 'repair', 'enter', 'exit'];
const checks = [];
const check = (name, run) => checks.push({name, run});
const file = path => new URL(`../${path}`, import.meta.url);
const settle = () => new Promise(resolve => setImmediate(resolve));
const fighter = (crewId, extra = {}) => ({crewId, x: 0, y: 0, z: 0, yaw: 0,
  speed: 0, airHeight: 0, knockedDown: false, ...extra});
const options = (detail = 'near', time = .25) => ({active: true, enabled: true, detail, time});
const meshes = group => {
  const result = []; group.traverse(node => {if (node.isSkinnedMesh) result.push(node);}); return result;
};
const visible = node => {
  for (let ancestor = node; ancestor; ancestor = ancestor.parent) if (!ancestor.visible) return false;
  return true;
};
const detailOf = node => {
  for (let ancestor = node; ancestor; ancestor = ancestor.parent) {
    const label = String(ancestor.userData?.lod || ancestor.name).toLowerCase();
    if (/(^|[-_ ])near($|[-_ ])/.test(label)) return 'near';
    if (/(^|[-_ ])far($|[-_ ])/.test(label)) return 'far';
  }
  return null;
};
// WebGLRenderer submits geometry groups only for material arrays. A mesh with
// one material draws once, even when BoxGeometry retains its six face groups.
const primitiveCount = mesh => Array.isArray(mesh.material) ? mesh.geometry.groups.length : 1;
function readGlb(id) {
  // A fitted body can be measured against every existing acceptance check before
  // it replaces the released file. The normal command uses the installed crew.
  const folder = process.env.CREW_TRIAL === id ? 'trial' : 'crew';
  const path = file(`public/assets/models/wasteland/${folder}/${id}.glb`);
  assert.ok(existsSync(path), `${id}: exported crew GLB is missing`);
  const bytes = readFileSync(path);
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(4), 2); assert.equal(bytes.readUInt32LE(8), bytes.length);
  let json, binary;
  for (let offset = 12; offset < bytes.length;) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    const chunk = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8'));
    if (type === 0x004e4942) binary = chunk;
    offset += 8 + length;
  }
  assert.ok(json && binary, `${id}: GLB needs JSON and embedded geometry`);
  return {bytes, json, binary};
}
// Slice each triangle at shin height. A studio-coloured web can span the
// centreline even when all three of its vertices lie outside the opening.
function checkLegOpening(geometry, id) {
  const positions = geometry.attributes.position;
  const indices = geometry.index.array;
  let left = false, right = false;
  for (let i = 0; i < indices.length; i += 3) {
    const crossings = [];
    for (let edge = 0; edge < 3; edge++) {
      const a = indices[i + edge], b = indices[i + (edge + 1) % 3];
      const ya = positions.getY(a), yb = positions.getY(b);
      if ((ya < .45) === (yb < .45)) continue;
      const t = (.45 - ya) / (yb - ya);
      crossings.push(positions.getX(a) + t * (positions.getX(b) - positions.getX(a)));
    }
    if (!crossings.length) continue;
    const onLeft = Math.max(...crossings) < -.01;
    const onRight = Math.min(...crossings) > .01;
    assert.ok(onLeft || onRight, id + ': studio between the shins must remain open');
    left ||= onLeft;
    right ||= onRight;
  }
  assert.ok(left && right, id + ': both lower legs cross the slice');
}
async function parseAsset(bytes) {
  // Node has no browser image decoder. Inspect embedded PNG dimensions below,
  // and substitute only texture decoding while loading real skins and clips.
  const loader = new GLTFLoader();
  loader.register(() => ({name: 'TEST_EMBEDDED_TEXTURE', loadTexture: () => Promise.resolve(new THREE.Texture())}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}

function photoMask(id) {
  const spec = FRONT_MASK[id], pixels = inflateSync(Buffer.from(spec.mask, 'base64'));
  const at = (row, col) => row >= 0 && row < spec.rows && col >= 0 && col < spec.cols && pixels[row * spec.cols + col] === 1;
  const covers = (x, y, margin = 0) => {
    const row = Math.round(spec.sole - y / spec.scale), col = Math.round(spec.centre + x / spec.scale);
    for (let dy = -margin; dy <= margin; dy++) for (let dx = -margin; dx <= margin; dx++)
      if (at(row + dy, col + dx)) return true;
    return false;
  };
  return {...spec, at, covers};
}
function restLevel(asset, detail) {
  const level = meshes(asset.scene).filter(mesh => detailOf(mesh) === detail);
  assert.equal(level.length, 1);
  asset.scene.updateMatrixWorld(true);
  for (const mesh of level) {mesh.skeleton.update(); mesh.material.side = THREE.FrontSide;}
  return level;
}
function firstHit(level, x, y, direction = 1) {
  return new THREE.Raycaster(new THREE.Vector3(x, y, 2 * direction),
    new THREE.Vector3(0, 0, -direction), 0, 4).intersectObjects(level, false)[0];
}
function isArm(mesh, index) {
  const joints = mesh.geometry.attributes.skinIndex, weights = mesh.geometry.attributes.skinWeight;
  return [0, 1, 2, 3].some(slot => weights.getComponent(index, slot) > 0 &&
    /arm|hand/.test(mesh.skeleton.bones[joints.getComponent(index, slot)].name));
}
function trunkWidth(mesh, height) {
  const indices = mesh.geometry.index.array, crossings = [];
  for (let i = 0; i < indices.length; i += 3) {
    if (isArm(mesh, indices[i])) continue;
    for (let edge = 0; edge < 3; edge++) {
      const a = mesh.getVertexPosition(indices[i + edge], new THREE.Vector3());
      const b = mesh.getVertexPosition(indices[i + (edge + 1) % 3], new THREE.Vector3());
      if ((a.y < height) === (b.y < height)) continue;
      crossings.push(a.x + (height - a.y) / (b.y - a.y) * (b.x - a.x));
    }
  }
  assert.ok(crossings.length > 0, 'trunk slice must cross the body');
  return Math.max(...crossings) - Math.min(...crossings);
}
function closedParts(geometry) {
  // glTF splits vertices at UV/colour seams. Weld equal positions before
  // checking surface edges and connected parts; never weld nearby surfaces.
  const positions = geometry.attributes.position, keys = new Map(), welded = [];
  for (let i = 0; i < positions.count; i++) {
    const key = [positions.getX(i), positions.getY(i), positions.getZ(i)].map(n => n.toFixed(6)).join(',');
    if (!keys.has(key)) keys.set(key, keys.size);
    welded.push(keys.get(key));
  }
  const parents = Array.from({length: keys.size}, (_, i) => i), edges = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  const indices = geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = welded[indices[i + j]], b = welded[indices[i + (j + 1) % 3]];
    parents[root(a)] = root(b);
    const key = a < b ? `${a}/${b}` : `${b}/${a}`;
    edges.set(key, (edges.get(key) || 0) + 1);
  }
  return {parts: new Set(parents.map((_, i) => root(i))).size,
    openEdges: [...edges.values()].filter(count => count !== 2).length};
}

check('photographic outline references retain their approved source bytes', () => {
  for (const [id, sheet] of CREW.map((id, i) => [id, i < 4 ? 1 : 2]))
    assert.equal(createHash('sha256').update(readFileSync(file(`tools/blender/references/shared/wasteland-crew-${sheet}.png`))).digest('hex'),
      FRONT_MASK[id].sourceSha256);
});

check('headless regeneration source and original GFX-00 source remain available', () => {
  // SPEC 0.7: the Blender scripts are the committed source; .blend files are rebuilt, not shipped.
  assert.ok(!existsSync(file('public/assets/models/wasteland/test-fighter.blend')), 'SPEC 0.7: Blender files are rebuilt by the script and never shipped in public/');
  for (const path of ['tools/blender/people-crew.py', 'tools/blender/people-head.py',
    'tools/blender/crew_shell.py', 'tools/blender/crew_rig.py', 'tools/blender/test-fighter.py',
    'public/assets/models/wasteland/test-fighter.glb']) {
    assert.ok(existsSync(file(path)), `${path} is missing`);
    assert.ok(readFileSync(file(path)).length > 100, `${path} is empty`);
  }
});
// Source columns well inside the arm, its gap, and the adjacent waist cloth.
// Read these from the named person's photograph, independently of the mesh.
const photographedArmGaps = {
  tusk: [
    {row:295, arm:39, air:67, waist:88}, {row:295, arm:245, air:219, waist:198},
    {row:315, arm:36, air:61, waist:87}, {row:315, arm:243, air:221, waist:196},
  ],
  jax: [
    {row:275, arm:43, air:59, waist:78}, {row:278, arm:42, air:59, waist:80},
    {row:321, arm:192, air:179, waist:162}, {row:333, arm:193, air:182, waist:162},
  ],
  dune: [
    {row:257, arm:46, air:66, waist:81}, {row:260, arm:48, air:66, waist:85},
    {row:257, arm:187, air:173, waist:159}, {row:260, arm:190, air:174, waist:158},
  ],
  wren: [
    {row:300, arm:38, air:50, waist:73}, {row:312, arm:35, air:49, waist:73},
    {row:300, arm:171, air:157, waist:138}, {row:312, arm:172, air:159, waist:139},
  ],
  odessa: [
    {row:280, arm:44, air:61, waist:83}, {row:280, arm:184, air:165, waist:141},
    {row:290, arm:44, air:58, waist:79}, {row:290, arm:185, air:168, waist:143},
  ],
  nell: [
    {row:270, arm:38, air:53, waist:66}, {row:270, arm:161, air:145, waist:131},
    {row:275, arm:36, air:52, waist:71}, {row:275, arm:160, air:145, waist:126},
  ],
  rook: [
    {row:305, arm:30, air:48, waist:67}, {row:305, arm:198, air:183, waist:161},
    {row:325, arm:26, air:41, waist:65}, {row:325, arm:201, air:188, waist:165},
  ],
  cinder: [
    {row:260, arm:50, air:64, waist:77}, {row:260, arm:176, air:159, waist:145},
    {row:270, arm:49, air:62, waist:77}, {row:270, arm:178, air:161, waist:147},
  ],
};
for (const id of CREW) {
  if (photographedArmGaps[id]) check(`${id}: its photograph separates each arm from the waist`, async () => {
    const asset = await parseAsset(readGlb(id).bytes), photo = FRONT_MASK[id];
    for (const detail of ['near', 'far']) {
      const level = restLevel(asset, detail);
      for (const {row, arm, air, waist} of photographedArmGaps[id]) {
        const y = (photo.sole - row) * photo.scale;
        for (const direction of [-1, 1]) {
          const hit = column => firstHit(level, (column - photo.centre) * photo.scale, y, direction);
          const atArm = hit(arm), atWaist = hit(waist);
          assert.ok(atArm && isArm(atArm.object, atArm.face.a), `${id}/${detail} misses its arm at ${arm},${row}`);
          assert.equal(Boolean(hit(air)), false, `${id}/${detail} fills the photographed gap at ${air},${row}`);
          assert.ok(atWaist && !isArm(atWaist.object, atWaist.face.a), `${id}/${detail} misses its waist at ${waist},${row}`);
        }
      }
    }
  });
  check(`${id}: photographic thigh air stays open from crotch to shins`, async () => {
    const asset = await parseAsset(readGlb(id).bytes), photo = photoMask(id), failures = [];
    let crotch = 0;
    for (let y = .45; y < photo.height * .65; y += photo.scale)
      if (!photo.covers(0, y)) crotch = y;
    for (const detail of ['near', 'far']) {
      const level = restLevel(asset, detail);
      let rays = 0, blocked = 0; const examples = [];
      for (let y = crotch - .05; y >= .45; y -= .02) for (let x = -.10; x <= .10; x += .01) {
        // Stay one source pixel inside air, avoiding boundary raster rounding.
        if (photo.covers(x, y, 1)) continue;
        rays++;
        if (firstHit(level, x, y)) {blocked++; if (examples.length < 8) examples.push([x,y]);}
      }
      console.log(`LEGS ${id}/${detail}: ${blocked}/${rays} blocked; crotch=${crotch.toFixed(4)} examples=${JSON.stringify(examples)}`);
      assert.ok(rays > 0);
      if (blocked) failures.push(`${detail}: ${blocked} thigh rays blocked`);
    }
    assert.deepEqual(failures, []);
  });
  check(`${id}: flank trunk vertices stay within the photographed outline`, async () => {
    const asset = await parseAsset(readGlb(id).bytes), photo = photoMask(id), failures = [];
    for (const detail of ['near', 'far']) {
      const [mesh] = restLevel(asset, detail), positions = mesh.geometry.attributes.position;
      let outside = 0, checked = 0; const examples = [];
      for (let i = 0; i < positions.count; i++) {
        const y = positions.getY(i), x = positions.getX(i);
        const inBand = y >= .60 * photo.height / 1.83 && y <= 1.32 * photo.height / 1.83;
        const onReturn = mesh.geometry.attributes.color?.getX(i) < .999;
        if (isArm(mesh, i) || (!inBand && !onReturn)) continue;
        checked++;
        if (!photo.covers(x, y, 1)) {outside++; if (examples.length < 8) examples.push([x,y]);}
      }
      console.log(`OUTLINE ${id}/${detail}: ${outside}/${checked} outside examples=${JSON.stringify(examples)}`);
      if (outside) failures.push(`${detail}: ${outside} vertices outside`);
    }
    assert.deepEqual(failures, []);
  });
  check(`${id}: aim waist is no wider than its armpit chest`, async () => {
    const asset = await parseAsset(readGlb(id).bytes), unit = FRONT_MASK[id].height / 1.83;
    const clip = asset.animations.find(item => item.name === 'aim'), mixer = new THREE.AnimationMixer(asset.scene);
    mixer.clipAction(clip).play(); mixer.setTime(clip.duration / 2); asset.scene.updateMatrixWorld(true);
    const failures = [];
    for (const mesh of meshes(asset.scene)) {
      mesh.skeleton.update();
      const waist = trunkWidth(mesh, 1.02 * unit), chest = trunkWidth(mesh, 1.32 * unit);
      console.log(`WAIST ${id}/${detailOf(mesh)}: waist=${(waist * 100).toFixed(2)}cm chest=${(chest * 100).toFixed(2)}cm`);
      if (waist > chest) failures.push(`${detailOf(mesh)}: waist ${waist} > chest ${chest}`);
    }
    assert.deepEqual(failures, []);
  });
  for (const direction of [1, -1]) check(`${id}: ${direction === 1 ? 'front' : 'back'} first-hit rays cover photographed arm contact to its outer edge`, async () => {
    const asset = await parseAsset(readGlb(id).bytes);
    const failures = [], photo = photoMask(id);
    for (const detail of ['near', 'far']) {
      const level = restLevel(asset, detail);
        let rays = 0, missed = 0;
        const examples = [];
        for (const side of ARM_CONTACT[id]) for (const [x, y] of side) {
          for (const distance of [-.004, 0, .004, .008, .012, .016, .020]) {
            const offset = Math.sign(x) * distance;
            if (!photo.covers(x + offset, y)) continue;
            rays++;
            if (!firstHit(level, x + offset, y, direction)) {
              missed++;
              if (examples.length < 3) examples.push([x + offset, y]);
            }
          }
        }
        assert.ok(rays > 0, `${id}: empty contact grid`);
        console.log(`CONTACT ${id}/${detail}/${direction === 1 ? 'front' : 'back'}: ${rays - missed}/${rays} hit`);
        if (missed) failures.push(`${detail}/${direction}: ${missed}/${rays} missed; first coordinates ${JSON.stringify(examples)}`);
    }
    assert.deepEqual(failures, [], failures.join('; '));
  });
  check(`${id}: raised arms never stretch a triangle edge beyond 1.6 times rest`, async () => {
    const asset = await parseAsset(readGlb(id).bytes);
    const skins = meshes(asset.scene);
    const failures = [];
    for (const name of ['aim', 'fire', 'reload', 'repair', 'enter']) {
      const clip = asset.animations.find(item => item.name === name);
      assert.ok(clip?.duration > 0, `${id}: missing ${name}`);
      const mixer = new THREE.AnimationMixer(asset.scene);
      mixer.clipAction(clip).play();
      mixer.setTime(clip.duration / 2);
      asset.scene.updateMatrixWorld(true);
      for (const mesh of skins) {
        mesh.skeleton.update();
        const rest = mesh.geometry.attributes.position;
        const posed = Array.from({length: rest.count}, (_, i) => mesh.getVertexPosition(i, new THREE.Vector3()));
        const indices = mesh.geometry.index.array;
        let maximum = 0, stretched = 0;
        const a = new THREE.Vector3(), b = new THREE.Vector3();
        for (let i = 0; i < indices.length; i += 3) {
          for (let edge = 0; edge < 3; edge++) {
            const u = indices[i + edge], v = indices[i + (edge + 1) % 3];
            const length = a.fromBufferAttribute(rest, u).distanceTo(b.fromBufferAttribute(rest, v));
            const moved = posed[u].distanceTo(posed[v]);
            const ratio = length > 1e-10 ? moved / length : moved > 1e-10 ? Infinity : 1;
            maximum = Math.max(maximum, ratio);
            if (ratio > 1.6) stretched++;
          }
        }
        const label = `${id}/${detailOf(mesh)}/${name}`;
        console.log(`EDGE ${label}: max=${maximum.toFixed(4)} stretched=${stretched}`);
        if (stretched) failures.push(`${label}: ${maximum.toFixed(4)}x (${stretched} edges)`);
      }
      mixer.stopAllAction(); mixer.uncacheRoot(asset.scene);
    }
    assert.deepEqual(failures, [], failures.join('; '));
  });
  check(`${id}: self-contained rig, both geometry budgets and 1024 texture set`, async () => {
    assert.ok(!existsSync(file(`public/assets/models/wasteland/crew/${id}.blend`)), `${id}: SPEC 0.7: Blender files are rebuilt by the script and never shipped in public/`);
    const {bytes, json, binary} = readGlb(id);
    assert.ok(bytes.length <= byteBudget[id], `${id} exceeds the released ${byteBudget[id]}-byte file`);
    for (const item of [...(json.buffers || []), ...(json.images || [])])
      assert.ok(!item.uri || item.uri.startsWith('data:'), `${id}: asset requires an external resource`);
    assert.ok(json.images?.length > 0, `${id}: no texture set is embedded`);
    const roles = new Map();
    for (const material of json.materials || []) {
      for (const [role, texture] of Object.entries({color: material.pbrMetallicRoughness?.baseColorTexture,
        surface: material.pbrMetallicRoughness?.metallicRoughnessTexture, normal: material.normalTexture,
        occlusion: material.occlusionTexture, emissive: material.emissiveTexture})) {
        if (!texture) continue;
        const source = json.textures[texture.index].source;
        if (!roles.has(role)) roles.set(role, new Set()); roles.get(role).add(source);
      }
    }
    assert.ok(roles.has('color'), `${id}: a readable textured outfit needs a base color map`);
    for (const [role, sources] of roles) assert.equal(sources.size, 1, `${id}: more than one ${role} atlas`);
    for (const image of json.images) {
      let png;
      if (image.uri) {
        assert.match(image.uri, /^data:image\/png;base64,/); png = Buffer.from(image.uri.split(',')[1], 'base64');
      } else {
        assert.equal(image.mimeType, 'image/png', `${id}: retain lossless PNG texture sources`);
        const view = json.bufferViews[image.bufferView];
        png = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      }
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.equal(png.readUInt32BE(16), 1024); assert.equal(png.readUInt32BE(20), 1024);
    }
    const asset = await parseAsset(bytes), skins = meshes(asset.scene);
    for (const [detail, limit] of [['near', 8000], ['far', 1740]]) {
      const level = skins.filter(mesh => detailOf(mesh) === detail);
      assert.ok(level.length, `${id}: ${detail} bound geometry is missing`);
      const triangles = level.reduce((sum, mesh) => sum +
        (mesh.geometry.index?.count || mesh.geometry.attributes.position.count) / 3, 0);
      assert.ok(triangles > 0 && triangles <= limit, `${id}: ${detail} has ${triangles} triangles; limit ${limit}`);
      assert.equal(level.reduce((sum, mesh) => sum + primitiveCount(mesh), 0), 1,
        `${id}: ${detail} draws the whole photographed body once`);
      const vertices = level.reduce((sum, mesh) => sum + mesh.geometry.attributes.position.count, 0);
      console.log(`BUDGET ${id}/${detail}: draws=1 vertices=${vertices} triangles=${triangles}`);
      assert.ok(vertices <= vertexBudget[id][detail === 'near' ? 0 : 1],
        `${id}: ${detail} exceeds its pre-repair vertex budget with ${vertices} vertices`);
      for (const mesh of level) {
        checkLegOpening(mesh.geometry, id);
        const parts = closedParts(mesh.geometry);
        console.log(`PARTS ${id}/${detail}: ${JSON.stringify(parts)}`);
        assert.deepEqual(parts, {parts: 3, openEdges: 0}, `${id}/${detail}: trunk and two arms must remain closed separate solids`);
        assert.ok(mesh.skeleton?.bones.length, `${id}: mesh is not bound to a skeleton`);
        for (const attribute of Object.values(mesh.geometry.attributes))
          assert.ok(Array.from(attribute.array).every(Number.isFinite), `${id}: non-finite geometry`);
        const weights = mesh.geometry.attributes.skinWeight;
        assert.ok(weights, `${id}: missing skin weights`);
        for (let index = 0; index < weights.count; index++) assert.ok(Math.abs(
          weights.getX(index) + weights.getY(index) + weights.getZ(index) + weights.getW(index) - 1) < .001);
      }
    }
  });
  check(`${id}: all twelve clips deform the bound skin`, async () => {
    const asset = await parseAsset(readGlb(id).bytes);
    const skins = meshes(asset.scene).filter(mesh => detailOf(mesh) === 'near');
    assert.ok(skins.length, `${id}: no near skin to animate`);
    for (const name of CLIPS) {
      const clip = asset.animations.find(item => item.name === name);
      assert.ok(clip?.duration > 0, `${id}: ${name} clip is missing`);
      const mixer = new THREE.AnimationMixer(asset.scene);
      mixer.clipAction(clip).play();
      const sample = time => {
        mixer.setTime(time); asset.scene.updateMatrixWorld(true);
        return skins.flatMap(mesh => {
          mesh.skeleton.update(); const points = [], count = mesh.geometry.attributes.position.count;
          for (let index = 0; index < count; index += Math.max(1, Math.floor(count / 256)))
            points.push(...mesh.getVertexPosition(index, new THREE.Vector3()).toArray());
          return points;
        });
      };
      const first = sample(0);
      const changed = [.23, .61].some(fraction => sample(clip.duration * fraction)
        .some((value, index) => Math.abs(value - first[index]) > .001));
      assert.ok(changed, `${id}: ${name} has no visible bound-vertex deformation`);
      mixer.stopAllAction(); mixer.uncacheRoot(asset.scene);
    }
  });
}

function fixture(id) {
  const scene = new THREE.Group(), disposed = {geometry: 0, material: 0};
  const material = new THREE.MeshStandardMaterial();
  material.addEventListener('dispose', () => disposed.material++);
  for (const detail of ['near', 'far']) {
    const geometry = new THREE.BoxGeometry(.5, 1.8, .3);
    geometry.translate(0, .9, 0);
    const count = geometry.attributes.position.count, weights = new Float32Array(count * 4);
    for (let index = 0; index < count; index++) weights[index * 4] = 1;
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    geometry.addEventListener('dispose', () => disposed.geometry++);
    const mesh = new THREE.SkinnedMesh(geometry, material), bone = new THREE.Bone();
    bone.name = `Root_${detail}`; mesh.name = `${id}-${detail}`; mesh.userData.lod = detail;
    mesh.add(bone); mesh.bind(new THREE.Skeleton([bone])); scene.add(mesh);
  }
  const animations = CLIPS.map((name, index) => new THREE.AnimationClip(name, 1,
    ['near', 'far'].map(detail => new THREE.NumberKeyframeTrack(`Root_${detail}.position[y]`,
      [0, .5, 1], [0, .03 * (index + 1), 0]))));
  return {scene, animations, disposed};
}
async function ready(roster, loadAsset) {
  const view = createRiggedFighterFigures({loadAsset});
  view.update(roster, options()); await settle(); view.update(roster, options()); return view;
}
check('crew requests are keyed by actual ID and shared between duplicates and frames', async () => {
  const requests = [], roster = [...CREW.map(id => fighter(id)), fighter('rook')];
  const view = await ready(roster, async id => {requests.push(id); return fixture(id);});
  try {
    for (let index = 0; index < 5; index++) view.update(roster, options());
    await settle(); assert.deepEqual([...requests].sort(), [...CREW].sort());
    const shown = meshes(view.group).filter(visible);
    assert.equal(shown.length, roster.length, 'exactly one LOD must draw for each fighter');
    for (const id of CREW) assert.ok(shown.some(mesh => mesh.name.startsWith(`${id}-`)), `wrong model for ${id}`);
    const rook = shown.filter(mesh => mesh.name.startsWith('rook-'));
    assert.equal(rook.length, 2); assert.notEqual(rook[0].skeleton, rook[1].skeleton);
    assert.notEqual(rook[0].skeleton.bones[0], rook[1].skeleton.bones[0]);
  } finally {view.dispose();}
});
check('twelve fighters switch detail without requests, new meshes or hidden LOD draws', async () => {
  let loads = 0; const roster = Array.from({length: 12}, (_, index) => fighter(CREW[index % 8], {x: index * 2}));
  const view = await ready(roster, async id => {loads++; return fixture(id);});
  try {
    const identities = meshes(view.group).map(mesh => [mesh.uuid, mesh.geometry.uuid, mesh.material.uuid]);
    for (const detail of ['far', 'near', 'far']) {
      view.update(roster, options(detail));
      const shown = meshes(view.group).filter(visible);
      assert.equal(shown.length, 12); assert.ok(shown.every(mesh => detailOf(mesh) === detail));
      assert.ok(shown.reduce((sum, mesh) => sum + primitiveCount(mesh), 0) <= 24);
      assert.deepEqual(meshes(view.group).map(mesh => [mesh.uuid, mesh.geometry.uuid, mesh.material.uuid]), identities,
        'detail switching must reuse prepared meshes and materials');
    }
    assert.equal(loads, 8);
  } finally {view.dispose();}
});
check('failed crew preserves its fallback while another crew renders normally', async () => {
  const calls = [];
  const roster = [fighter('rook'), fighter('nell', {x: 4})];
  const view = await ready(roster, async id => {
    calls.push(id); if (id === 'nell') throw new Error('controlled crew failure'); return fixture(id);
  });
  try {
    for (let index = 0; index < 4; index++) view.update(roster, options());
    await settle(); assert.deepEqual(calls.sort(), ['nell', 'rook']);
    assert.equal(meshes(view.group).filter(visible).length, 1);
    let fallback = 0;
    view.group.traverse(node => {if (node.isInstancedMesh && visible(node)) fallback += node.count;});
    assert.ok(fallback > 0, 'failed crew must remain visible as a primitive fallback');
  } finally {view.dispose();}
});
check('disposing pending crew requests releases every late asset once', async () => {
  const pending = new Map(), assets = new Map();
  const view = createRiggedFighterFigures({loadAsset: id => new Promise(resolve => pending.set(id, resolve))});
  view.update([fighter('rook'), fighter('nell')], options()); await settle();
  view.dispose(); view.dispose();
  for (const [id, resolve] of pending) {const asset = fixture(id); assets.set(id, asset); resolve(asset);}
  await settle();
  assert.deepEqual([...pending.keys()].sort(), ['nell', 'rook']);
  assert.equal(view.group.children.length, 0);
  for (const asset of assets.values()) assert.deepEqual(asset.disposed, {geometry: 2, material: 1});
});
check('first-person hiding applies to the selected local crew at either detail', async () => {
  const local = fighter('nell', {x: 8}), roster = [fighter('rook'), {fighter: local, local: true}];
  const view = await ready(roster, async id => fixture(id));
  try {
    const camera = new THREE.PerspectiveCamera();
    for (const detail of ['near', 'far']) {
      view.update(roster, options(detail));
      for (const [distance, expected] of [[0, 1], [6, 2]]) {
        camera.position.set(local.x + distance, local.y + 1.62, local.z);
        let drawn = 0;
        for (const mesh of meshes(view.group).filter(visible)) {
          mesh.onBeforeRender(null, null, camera, mesh.geometry, mesh.material, null);
          if (mesh.geometry.drawRange.count > 0 && mesh.material.visible && camera.layers.test(mesh.layers)) drawn++;
          mesh.onAfterRender(null, null, camera, mesh.geometry, mesh.material, null);
        }
        assert.equal(drawn, expected, `${detail}: local eye/distant body visibility is wrong`);
      }
    }
  } finally {view.dispose();}
});

const bonePose = group => meshes(group).filter(mesh => detailOf(mesh) === 'near' && visible(mesh))
  .flatMap(mesh => mesh.skeleton.bones.flatMap(bone => [...bone.position.toArray(),
    ...bone.quaternion.toArray(), ...bone.scale.toArray()]));

check('an airborne jump late in the race advances the actual authored bone pose', async () => {
  const asset = await parseAsset(readGlb('rook').bytes);
  const entry = {fighter: fighter('rook', {airHeight: .2, verticalSpeed: 4, y: .2})};
  const view = await ready([entry], async () => asset);
  try {
    view.update([entry], options('near', 10)); const first = bonePose(view.group);
    Object.assign(entry.fighter, {airHeight: .8, verticalSpeed: 2, y: .8});
    view.update([entry], options('near', 10.2)); const later = bonePose(view.group);
    assert.ok(first.some((value, index) => Math.abs(value - later[index]) > .001),
      'jump at 10 and 10.2 seconds must not stay clamped at the authored clip endpoint');
  } finally {view.dispose();}
});

for (const [clip, duration] of [['get-up', .8], ['enter', .65], ['exit', .65]]) {
  check(`${clip} reaches the authored endpoint within its simulation event window`, async () => {
    const asset = await parseAsset(readGlb('rook').bytes);
    const authored = asset.animations.find(item => item.name === clip);
    assert.ok(authored?.duration > 0);
    const entry = {fighter: fighter('rook'), presentation: {clip, startedAt: 10, duration}};
    const view = await ready([entry], async () => asset);
    try {
      const progress = .999;
      view.update([entry], options('near', 10 + duration * progress));
      const actual = bonePose(view.group);
      const mixer = new THREE.AnimationMixer(asset.scene);
      const action = mixer.clipAction(authored);
      action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; action.play();
      mixer.setTime(authored.duration * progress); asset.scene.updateMatrixWorld(true);
      const expected = bonePose(asset.scene);
      assert.equal(actual.length, expected.length);
      const error = Math.max(...actual.map((value, index) => Math.abs(value - expected[index])));
      mixer.stopAllAction(); mixer.uncacheRoot(asset.scene);
      assert.ok(error < .002,
        `${clip} ends mid-pose: maximum bone component error ${error} at 99.9% of its event window`);
    } finally {view.dispose();}
  });
}

let failures = 0;
for (const {name, run} of checks) {
  try { await run(); } catch (error) { failures++; console.error(`FAIL ${name}: ${error.message}`); }
}
console.log(`Crew fighters: ${checks.length} checks, ${checks.length - failures} passed, ${failures} failed.`);
if (failures) process.exitCode = 1;
