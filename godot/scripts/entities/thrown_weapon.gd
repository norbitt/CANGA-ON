class_name ThrownWeapon
extends Node2D
## Arma arremessada (ex.: quando a munição zera) para atordoar inimigos e estender combos.

var weapon_id: String = "garrucha"
var vel: Vector2 = Vector2.ZERO
var damage: int = 18
var stun: float = 1.2
var bounces: int = 2
var life: float = 2.0
var hit_ids: Dictionary = {}
var alive: bool = true
var world_width: float = 720.0

func get_rect() -> Rect2:
	return Rect2(global_position - Vector2(6, 4), Vector2(12, 8))

func _physics_process(delta: float) -> void:
	if not alive:
		return
	life -= delta
	vel.y += 520.0 * delta
	global_position += vel * delta
	rotation += (1.0 if vel.x >= 0.0 else -1.0) * delta * 18.0
	if global_position.x < 8.0 or global_position.x > world_width - 8.0:
		vel.x *= -0.6
		bounces -= 1
	if life <= 0.0 or bounces < 0:
		alive = false
		queue_free()
		return
	queue_redraw()

func _draw() -> void:
	var col: Color = GameState.WEAPONS[weapon_id]["color"]
	draw_rect(Rect2(-6, -3, 12, 6), Color("#1a110b"))
	draw_rect(Rect2(-5, -2, 10, 4), col)
	draw_rect(Rect2(-2, -1, 4, 2), Color("#fff7d6"))
