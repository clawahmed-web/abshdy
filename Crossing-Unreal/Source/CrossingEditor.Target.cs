using UnrealBuildTool;
public class CrossingEditorTarget : TargetRules {
    public CrossingEditorTarget(TargetInfo Target) : base(Target) {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        ExtraModuleNames.Add("Crossing");
    }
}
