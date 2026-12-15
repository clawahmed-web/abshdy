using UnrealBuildTool;
public class CrossingEditorTarget : TargetRules {
    public CrossingEditorTarget(TargetInfo Target) : base(Target) {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V8;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_9;
        ExtraModuleNames.AddRange(new string[] {"Crossing","CrossingEditor"});
    }
}
