class_name PickupItem
extends Node2D
## Pickups: rapadura (cura), cantil (fôlego), estrela de couro (estilo) e arma.

var kind: String = "rapadura" # "rapadura" | "cantil" | "estrela" | "weapon"
var weapon_id: String = "garrucha"
var life: float = 14.0
var anim_time: float = 0.0

func get_rect() -> Rect2:
	return Rect2(global_position - Vector2(6, 6), Vector2(12, 12))

func _process(delta: float) -> void:
	anim_time += delta
	life -= delta
	if life <= 0.0:
		queue_free()
		return
	queue_redraw()

func _draw() -> void:
	var bob := sin(anim_time * 6.0) * 2.0
	if kind == "rapadura":
		draw_rect(Rect2(-5, -4 + bob, 11, 8), Color("#1a110b"))
		draw_rect(Rect2(-4, -3 + bob, 9, 6), Color("#e0a243"))
	elif kind == "cantil":
		draw_rect(Rect2(-4, -4 + bob, 9, 9), Color("#1a110b"))
		draw_rect(Rect2(-3, -3 + bob, 7, 7), Color("#3f8eb8"))
		draw_rect(Rect2(-1, -6 + bob, 3, 3), Color("#c98932"))
	elif kind == "estrela":
		draw_rect(Rect2(-1, -5 + bob, 3, 11), Color("#f0b842"))
		draw_rect(Rect2(-5, -1 + bob, 11, 3), Color("#f0b842"))
		draw_rect(Rect2(-3, -3 + bob, 7, 7), Color("#fff7d6"))
	else:
		draw_rect(Rect2(-6, -4 + bob, 12, 8), Color("#1a110b"))
		draw_rect(Rect2(-5, -3 + bob, 10, 6), Color("#5a6b48"))
		draw_rect(Rect2(-3, -1 + bob, 6, 2), Color("#f0b842"))
