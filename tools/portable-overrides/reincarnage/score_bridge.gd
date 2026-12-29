extends SceneTree

func _initialize():
    call_deferred("_boot")
    process_frame.connect(_poll)

func _boot():
    var scene_path = ProjectSettings.get_setting("application/run/main_scene")
    change_scene_to_file(scene_path)

var last_score = 0
var run_id = 0

func _poll():
    var scene = current_scene
    if not is_instance_valid(scene):
        return
    if scene.get_instance_id() != run_id:
        run_id = scene.get_instance_id()
        last_score = 0
    if "score" in scene:
        var value = scene.get("score")
        if typeof(value) == TYPE_INT and value > last_score:
            last_score = value
            if OS.has_feature("web"):
                JavaScriptBridge.eval("parent.postMessage({type:'bww:arcade-score',game:'reincarnage',score:%d},location.origin)" % value)
