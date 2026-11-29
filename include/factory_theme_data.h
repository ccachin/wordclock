#pragma once
// IDs/order 0..8 intentionally unchanged: existing calendar rules remain meaningful.
// symbol, id, name, description, front RGB, rear RGB, front effect/speed,
// rear effect/speed, word transition, hourly chime, spatial front effect/speed,
// hourly palette, intensity, effect duration, theme crossfade duration, harmony.
#define WC_FACTORY_THEME_ROWS(X) \
 X(intemporel,"warm-white","Intemporel","Un blanc chaud, sans mouvement inutile.",FFE2B5,BD813D,0,50,0,50,1,0,0,50,0,35,1500,1500,0) \
 X(ocean,"ocean","Océan","Des lettres claires sur un fond bleu qui respire.",B9EDFF,2066C9,0,50,1,12,11,0,0,50,0,32,2500,2200,0) \
 X(crepuscule,"sunset","Crépuscule","Une lumière dorée et un halo rose, comme le soir.",FFD08B,C44579,0,50,0,50,8,0,0,50,0,30,2300,2200,0) \
 X(foret,"forest","Forêt","Des verts doux et des apparitions discrètes.",DCEEB4,307A4C,0,50,1,8,7,0,0,50,0,30,2600,2000,0) \
 X(aurore,"aurora","Aurore","Des couleurs qui se déplacent lentement, en harmonie.",7CEFD1,7951DA,2,6,2,6,2,0,0,50,0,35,2400,2500,0) \
 X(zen,"ocean-pulse","Zen","Un souffle lent dans les lettres et derrière l’horloge.",D6F1D7,448E81,1,3,1,3,4,0,0,50,0,22,3000,2500,0) \
 X(cosmos,"aurora-flow","Cosmos","Un halo céleste et quelques étincelles à chaque changement de mots.",B5B6FF,32216D,0,50,3,8,10,0,0,50,0,38,2200,2000,0) \
 X(prisme,"rainbow","Prisme","Un spectre multicolore sur les deux faces.",F2A3FF,4DCEEA,0,50,3,30,5,0,1,30,0,45,1800,1500,0) \
 X(braise,"ember","Braise","Une lumière ambrée et des braises en mouvement.",FFBA64,CE381A,0,50,4,18,10,0,0,50,0,24,2000,2000,0) \
 X(porcelaine,"porcelain","Porcelaine","Un blanc doux et un halo minéral, entièrement fixes.",F5F3E8,8596AA,0,50,0,50,0,0,0,50,0,25,1500,1200,0) \
 X(eclipse,"eclipse","Éclipse","Une lumière bleutée et un halo violet discret.",D1D7EB,514479,0,50,0,50,9,0,0,50,0,20,2200,2200,0) \
 X(neon,"neon","Néon","Des contrastes électriques et un balayage des lettres.",42E8EE,EC3695,0,50,4,48,3,0,2,35,0,42,1900,1200,0) \
 X(tempo,"tempo","Tempo","Une nuance différente à chaque heure, et un signal lumineux.",FFC85A,DE7430,0,50,1,25,8,2,0,50,1,35,1800,1500,0) \
 X(horlogerie,"horology","Horlogerie","Un style classique et un clin d’œil lumineux à midi et minuit.",F3E6CF,826441,0,50,0,50,1,1,0,50,0,40,2500,1800,0)
#define WC_FACTORY_THEME_RGB(hex) 0x##hex##UL
