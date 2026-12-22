#!/usr/bin/env python3
"""Writes the settings screen into head.part. Run after changing the lists below, then run build.sh."""
import re, html, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "src"))
sel = lambda i, l, opts, s="": ("s", i, l, opts, s)
chk = lambda i, l, s="", sub=False: ("c", i, l, s, sub)
G = [
 ("Pokémon", [
  sel("wild", "Wild Pokémon", [("0","Unchanged"),("area","Swapped area by area"),("world","One swap for the whole game"),("each","Every slot random")], "Grass, caves, water and fishing."),
  sel("start", "Starters", [("0","Unchanged"),("three","Random, with two evolutions"),("any","Random, any Pokémon")], "The choice screen still shows the original three pictures."),
  chk("hide", "Keep my starters a surprise", "They're left out of the results until you choose in the game."),
  chk("start3", "Starters know exactly 3 moves", "At least one of them does damage."),
  sel("statics", "Legendaries, event battles and gifts", [("0","Unchanged"),("like","Legendary for legendary, others for others"),("any","Any Pokémon")], "They keep their original level. On the map they still look like the original."),
  chk("sim", "Swap for similar strength"),
  chk("fair", "Keep the start fair", "No overpowered Pokémon in the early game."),
  chk("xl", "Leave out legendaries"), chk("xm", "Leave out mythicals"), chk("xu", "Leave out Ultra Beasts"), chk("xp", "Leave out Paradox Pokémon")]),
 ("Trainers", [
  sel("train", "Trainers' Pokémon", [("0","Unchanged"),("rand","Random")]),
  chk("gr", "Change route trainers"), chk("gg", "Change gym leaders", "World Tournament leaders too."), chk("ge", "Change the Elite Four and Champion"), chk("gs", "Change rivals and story characters", "If this is off, your rival still uses your new starters."),
  sel("lvl", "Trainer levels", [("-30","30% lower"),("-15","15% lower"),("0","Unchanged"),("15","15% higher"),("30","30% higher"),("50","50% higher")]),
  chk("boss", "Change levels for bosses only"),
  sel("evolve", "Fully evolved Pokémon", [("0","Unchanged"),("50","From level 50"),("40","From level 40"),("30","From level 30")]),
  chk("six", "Bosses always have 6 Pokémon", "Gym leaders, the Elite Four and the Champion."),
  chk("titems", "Every trainer Pokémon holds a useful item"),
  chk("megas", "Mega Evolution stays with trainers who had it", "They get a Pokémon that can Mega Evolve, and its stone."),
  chk("leadtype", "Leaders keep their type"),
  chk("nouseless", "Remove moves that do nothing in battle", "Splash, for example."),
  chk("best", "Rivals use their 4 best moves", "Works even if trainers aren't random.")]),
 ("Moves and TMs", [
  sel("moves", "Level-up moves", [("0","Unchanged"),("type","Random, favouring its own types"),("prog","Random, getting stronger with level"),("rand","Completely random")]),
  sel("stab", "Moves of the Pokémon's own type", [("0","Normal mix"),("25","25%"),("50","50%"),("75","75%"),("100","100%")], "For random level-up moves."),
  chk("tm", "Random TM moves", "HMs stay the same. People in the game may still mention the old move."),
  sel("tmc", "Who can learn TM01 to TM95", [("0","Unchanged"),("sens","Random, but sensible for its type"),("rand","Completely random"),("all","Everyone can learn them")]),
  chk("hmall", "Everyone can learn HMs", "Cut, Fly, Surf, Strength, Waterfall and Dive.")]),
 ("Items and shops", [
  chk("field", "Shuffle items on the ground", "Key items and HMs stay put."),
  chk("hidden", "Shuffle hidden items and bins"),
  chk("gifts", "Random gifts from people", "Key items and HMs stay put."),
  chk("shops", "Themed random shops", "The second clerk in each city's Poké Mart sells one kind of thing."),
  chk("shopmix", "Add 2 TMs and battle items to each shop", "Needs themed random shops.")]),
 ("Abilities and stats", [
  sel("abil", "Abilities", [("0","Unchanged"),("fam","Random, same through a family"),("each","Random for every Pokémon")]),
  chk("g9", "Include Gen 9 abilities", "Good as Gold, for example."),
  chk("mega", "Random abilities for Mega forms too"),
  sel("stats", "Base stats", [("0","Unchanged"),("fam","Mixed within each family")], "Totals stay the same.")]),
 ("Game rules", [
  chk("nocap", "Remove the level cap", "Normally your badges limit how high you can level. Worth turning on if you raise trainer levels."),
  chk("noexp", "Turn off party-wide Exp.", "Only Pokémon that took part in the battle gain Exp., and they share it. Levelling is much slower.")]),
]
e = html.escape
def ctl(c):
    if c[0] == "s":
        _, i, l, o, s = c
        return f'<label class="f">{e(l)}<select id="{i}">' + "".join(f'<option value="{v}">{e(t)}</option>' for v, t in o) + "</select>" + (f"<small>{e(s)}</small>" if s else "") + "</label>"
    _, i, l, s, _ = c
    return f'<label class="ck"><input type="checkbox" id="{i}"><span>{e(l)}' + (f"<small>{e(s)}</small>" if s else "") + "</span></label>"
def group(n, cs):
    return f'<details class="grp" name="grp"><summary>{e(n)}<span class="cnt"></span></summary><div class="cols">' + "\n".join(ctl(c) for c in cs) + ("<p class='dim'>HMs can already be forgotten like other moves in this version of the game.</p>" if n=="Game rules" else "") + "</div></details>"
top = '''<div class="opts">
<label class="f">Shuffle code<input type="text" id="seed" maxlength="40" autocomplete="off" spellcheck="false"><small>The same code and settings always give the same game.</small></label>
<label class="f">Game player<select id="core"><option value="desmume2015">DeSmuME (faster)</option><option value="melonds">melonDS (more accurate)</option></select><small>For new games. Each game stays with the player it was started in, because their saves differ.</small></label>
<label class="ck"><input type="checkbox" id="diff"><span>Give everyone who uses my link a different shuffle</span></label>
</div>
'''
h = open("head.part", encoding="utf8").read()
a = h.index('<div class="opts">'); b = h.index('<div class="row" style="margin-top:20px"><button type="button" id="dice">')
h = h[:a] + top + "\n".join(group(*g) for g in G) + "\n" + h[b:]
open("head.part", "w", encoding="utf8").write(h)
