using UnrealBuildTool;
public class Crossing : ModuleRules {
    public Crossing(ReadOnlyTargetRules Target) : base(Target) {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new string[] {"Core","CoreUObject","Engine","InputCore","EnhancedInput","LevelSequence","MovieScene","AIModule","NavigationSystem"});
        PrivateDependencyModuleNames.Add("SlateCore");
        if (Target.bBuildEditor) PrivateDependencyModuleNames.Add("UnrealEd");
    }
}
