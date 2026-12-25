class_name StageProp
extends Node2D
## Caixotes destrutíveis e barris explosivos com reação em cadeia.

signal prop_broken(pos: Vector2)
signal barrel_exploded(pos: Vector2, radius: float, damage: int)

var kind: String = "crate" # "crate" | "barrel"
var hp: int = 24
var flash_timer: float = 0.0
var primed_timer: float = 0.0
var alive: bool = true
var anim_time: float = 0.0

func _ready() -> void:
	hp = 24 if kind == "crate" else 18

func get_size() -> Vector2:
	return Vector2(16, 16) if kind == "crate" else Vector2(14, 18)

func get_rect() -> Rect2:
	return Rect2(global_position, get_size())

func take_damage(dmg: int) -> void:
	if not alive:
		return
	hp -= dmg
	flash_timer = 0.09
	if hp <= 0:
		if kind == "barrel":
			if primed_timer <= 0.0:
				primed_timer = 0.14
		else:
			alive = false
			prop_broken.emit(global_position + get_size() * 0.5)
			queue_free()

func prime() -> void:
	if kind == "barrel" and alive and primed_timer <= 0.0:
		primed_timer = randf_range(0.12, 0.22)

func _physics_process(delta: float) -> void:
	anim_time += delta
	flash_timer = maxf(0.0, flash_timer - delta)
	if primed_timer > 0.0:
		primed_timer -= delta
		if primed_timer <= 0.0:
			alive = false
			barrel_exploded.emit(global_position + get_size() * 0.5, 74.0, 58)
			queue_free()
			return
	queue_redraw()

func _draw() -> void:
	var s := get_size()
	var blink := primed_timer > 0.0 and int(anim_time * 24.0) % 2 == 0
	var flash := flash_timer > 0.0 or blink
	if kind == "crate":
		draw_rect(Rect2(Vector2.ZERO, s), Color("#fff7d6") if flash else Color("#7a4b26"))
		draw_rect(Rect2(Vector2.ZERO, s), Color("#2b190d"), false, 1.0)
		if not flash:
			draw_line(Vector2(2, 2), s - Vector2(2, 2), Color("#472a15"), 1.0)
	else:
		draw_rect(Rect2(Vector2.ZERO, s), Color("#fff7d6") if flash else Color("#a8291e"))
		draw_rect(Rect2(Vector2.ZERO, s), Color("#1a110b"), false, 1.0)
		if not flash:
			draw_rect(Rect2(1, 3, s.x - 2, 2), Color("#241710"))
			draw_rect(Rect2(1, s.y - 5, s.x - 2, 2), Color("#241710"))
			draw_rect(Rect2(s.x * 0.5 - 2, s.y * 0.5 - 2, 4, 4), Color("#f0b842"))
