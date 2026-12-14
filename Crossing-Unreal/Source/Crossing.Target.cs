using UnrealBuildTool;
public class CrossingTarget : TargetRules {
    public CrossingTarget(TargetInfo Target) : base(Target) {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        ExtraModuleNames.Add("Crossing");
    }
}
