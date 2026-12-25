class_name CangacoProjectile
extends Node2D
## Projéteis balísticos, rifle perfurante e dinamite com pavio.

signal exploded(pos: Vector2, radius: float, damage: int, owner_team: String, kb: Vector2)

var owner_team: String = "player" # "player" | "enemy"
var kind: String = "bullet" # "bullet" | "pellet" | "rifle" | "dynamite"
var vel: Vector2 = Vector2.ZERO
var damage: int = 14
var kb: Vector2 = Vector2(90, -55)
var pierce_left: int = 0
var life: float = 1.6
var grav: float = 0.0
var fuse: float = 1.25
var radius: float = 68.0
var color: Color = Color("#f0b842")
var hit_ids: Dictionary = {}
var alive: bool = true
var anim_time: float = 0.0

func get_rect() -> Rect2:
	var s := Vector2(6, 8) if kind == "dynamite" else (Vector2(8, 3) if kind == "rifle" else Vector2(4, 3))
	return Rect2(global_position - s * 0.5, s)

func _physics_process(delta: float) -> void:
	if not alive:
		return
	anim_time += delta
	life -= delta
	vel.y += grav * delta
	global_position += vel * delta
	if kind == "dynamite":
		fuse -= delta
		if fuse <= 0.0:
			alive = false
			exploded.emit(global_position, radius, damage, owner_team, kb)
			queue_free()
			return
	if life <= 0.0:
		alive = false
		queue_free()
		return
	queue_redraw()

func _draw() -> void:
	if kind == "dynamite":
		draw_rect(Rect2(-3, -4, 6, 8), Color("#cc3a26"))
		draw_rect(Rect2(-2, -1, 4, 2), Color("#f0b842"))
		var spark := Color("#fff7d6") if int(anim_time * 24.0) % 2 == 0 else Color("#ff7d2e")
		draw_rect(Rect2(-1, -7, 3, 3), spark)
	elif kind == "rifle":
		var d := -1.0 if vel.x < 0.0 else 1.0
		draw_rect(Rect2(-d * 10.0, -1.5, 14.0, 3.0), Color("#ff9933"))
		draw_rect(Rect2(-3, -1.5, 8, 3), Color("#fff7d6"))
	else:
		draw_rect(Rect2(-3, -2, 6, 4), Color("#1a110b"))
		draw_rect(Rect2(-2, -1.5, 4, 3), color)
