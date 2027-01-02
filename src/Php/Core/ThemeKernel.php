<?php
declare(strict_types=1);

namespace Ragnamox\Core;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamox\Abilities\PageAbilities;
use Ragnamox\Abilities\StyleAbilities;
use Ragnamox\Abilities\TemplateAbilities;
use Ragnamox\Admin\AdminMenuRegistrar;
use Ragnamox\Admin\AdminPageRenderer;
use Ragnamox\Admin\GlobalStylesPageRenderer;
use Ragnamox\Admin\SettingsRepository;
use Ragnamox\Admin\SettingsSanitizer;
use Ragnamox\Builder\BuilderBootstrap;
use Ragnamox\Cli\RagnamoxCliCommand;
use Ragnamox\Components\ComponentPropertyResolver;
use Ragnamox\Components\ComponentRepository;
use Ragnamox\Domain\ElementTreeNormalizer;
use Ragnamox\Domain\ElementTreeValidator;
use Ragnamox\DynamicData\DynamicDataParser;
use Ragnamox\Elements\CodeSignatureGuard;
use Ragnamox\Elements\ElementCatalogBootstrap;
use Ragnamox\Elements\ElementRegistry;
use Ragnamox\Exporter\PackageExporter;
use Ragnamox\Exporter\PackageImporter;
use Ragnamox\Exporter\StandaloneThemeCompiler;
use Ragnamox\Forms\FormSubmissionHandler;
use Ragnamox\Mcp\McpAuthGuard;
use Ragnamox\Mcp\McpController;
use Ragnamox\Mcp\McpDispatcher;
use Ragnamox\Mcp\McpToolRegistry;
use Ragnamox\Mcp\Tools\PageTools;
use Ragnamox\Mcp\Tools\StyleTools;
use Ragnamox\Mcp\Tools\WorkflowTools;
use Ragnamox\Motion\GsapAssetEnqueuer;
use Ragnamox\Motion\GsapConfigSerializer;
use Ragnamox\Motion\TimelineRepository;
use Ragnamox\Personality\JokeCacheService;
use Ragnamox\Popups\PopupRenderer;
use Ragnamox\Query\QueryLoopEngine;
use Ragnamox\Rendering\ElementTreeRenderer;
use Ragnamox\Rendering\PageRenderer;
use Ragnamox\Rest\AdminToolsController;
use Ragnamox\Rest\AiChatController;
use Ragnamox\Rest\BuilderToolsController;
use Ragnamox\Rest\ComponentsController;
use Ragnamox\Rest\ElementsController;
use Ragnamox\Rest\ExportController;
use Ragnamox\Rest\MotionController;
use Ragnamox\Rest\PageContentController;
use Ragnamox\Rest\PageSettingsController;
use Ragnamox\Rest\PageSwitcherController;
use Ragnamox\Rest\PersonalityController;
use Ragnamox\Rest\RestRouteRegistrar;
use Ragnamox\Rest\SettingsController;
use Ragnamox\Rest\StylesController;
use Ragnamox\Rest\SubmissionsController;
use Ragnamox\Seo\SeoHeadRenderer;
use Ragnamox\Storage\DatabaseMigrator;
use Ragnamox\Storage\PageContentRepository;
use Ragnamox\Storage\PageRevisionRepository;
use Ragnamox\Storage\PageSettingsRepository;
use Ragnamox\Storage\SaveCoordinator;
use Ragnamox\Styling\BreakpointRegistry;
use Ragnamox\Styling\ColorPaletteRepository;
use Ragnamox\Styling\CssRuleBuilder;
use Ragnamox\Styling\CssVariableManager;
use Ragnamox\Styling\CustomFontStore;
use Ragnamox\Styling\DerivedCssCacheStore;
use Ragnamox\Styling\FrontendStyleEnqueuer;
use Ragnamox\Styling\GlobalClassRepository;
use Ragnamox\Styling\ResponsiveCssCompiler;
use Ragnamox\Styling\ThemeStyleEngine;
use Ragnamox\Styling\VariableRenamePropagator;
use Ragnamox\Templates\TemplateConditionEvaluator;
use Ragnamox\Templates\TemplatePostType;
use Ragnamox\Templates\TemplateResolver;
use Ragnamox\WooCommerce\WooBootstrap;

final class ThemeKernel
{
    private static ?self $instance = null;

    public function __construct(
        private readonly ServiceContainer $container,
    ) {
    }

    public static function boot(): self
    {
        if (self::$instance !== null) {
            return self::$instance;
        }

        $container = new ServiceContainer();
        $kernel = new self($container);
        $kernel->registerCoreServices();
        $kernel->registerStylingServices();
        $kernel->registerContentAndMcpServices();
        $kernel->registerHooks();

        self::$instance = $kernel;
        return $kernel;
    }

    public function container(): ServiceContainer
    {
        return $this->container;
    }

    private function registerCoreServices(): void
    {
        $c = $this->container;
        $c->set(ThemeSetup::class, static fn(): ThemeSetup => new ThemeSetup());
        $c->set(CapabilityManager::class, static fn(): CapabilityManager => new CapabilityManager());
        $c->set(JokeCacheService::class, static fn(): JokeCacheService => new JokeCacheService());
        $c->set(SystemInfoService::class, static fn(): SystemInfoService => new SystemInfoService());
        $c->set(SettingsSanitizer::class, static fn(): SettingsSanitizer => new SettingsSanitizer());
        $c->set(SettingsRepository::class, static fn(ServiceContainer $s): SettingsRepository => new SettingsRepository($s->get(SettingsSanitizer::class)));
        $c->set(FrontendSettingsHooks::class, static fn(ServiceContainer $s): FrontendSettingsHooks => new FrontendSettingsHooks($s->get(SettingsRepository::class)));
        $c->set(SeoHeadRenderer::class, static fn(ServiceContainer $s): SeoHeadRenderer => new SeoHeadRenderer(
            $s->get(SettingsRepository::class),
            $s->get(PageSettingsRepository::class),
            $s->get(DynamicDataParser::class),
        ));
        $c->set(AdminPageRenderer::class, static fn(ServiceContainer $s): AdminPageRenderer => new AdminPageRenderer(
            $s->get(SettingsRepository::class),
            $s->get(SystemInfoService::class),
            $s->get(AdminToolsController::class),
        ));
        $c->set(GlobalStylesPageRenderer::class, static fn(ServiceContainer $s): GlobalStylesPageRenderer => new GlobalStylesPageRenderer($s->get(StyleAbilities::class)));
        $c->set(AdminMenuRegistrar::class, static fn(ServiceContainer $s): AdminMenuRegistrar => new AdminMenuRegistrar(
            $s->get(AdminPageRenderer::class),
            $s->get(GlobalStylesPageRenderer::class),
        ));
        $c->set(TemplatePostType::class, static fn(): TemplatePostType => new TemplatePostType());
        $c->set(WooBootstrap::class, static fn(ServiceContainer $s): WooBootstrap => new WooBootstrap($s->get(DynamicDataParser::class)));
        $c->set(RagnamoxCliCommand::class, static fn(): RagnamoxCliCommand => new RagnamoxCliCommand());
    }

    private function registerStylingServices(): void
    {
        $c = $this->container;
        $c->set(CssRuleBuilder::class, static fn(): CssRuleBuilder => new CssRuleBuilder());
        $c->set(BreakpointRegistry::class, static fn(): BreakpointRegistry => new BreakpointRegistry());
        $c->set(CssVariableManager::class, static fn(): CssVariableManager => new CssVariableManager());
        $c->set(ColorPaletteRepository::class, static fn(): ColorPaletteRepository => new ColorPaletteRepository());
        $c->set(GlobalClassRepository::class, static fn(): GlobalClassRepository => new GlobalClassRepository());
        $c->set(CustomFontStore::class, static fn(): CustomFontStore => new CustomFontStore());
        $c->set(ThemeStyleEngine::class, static fn(ServiceContainer $s): ThemeStyleEngine => new ThemeStyleEngine($s->get(CssRuleBuilder::class)));
        $c->set(VariableRenamePropagator::class, static fn(ServiceContainer $s): VariableRenamePropagator => new VariableRenamePropagator(
            $s->get(CssVariableManager::class),
            $s->get(GlobalClassRepository::class),
            $s->get(ThemeStyleEngine::class),
        ));
        $c->set(ResponsiveCssCompiler::class, static fn(ServiceContainer $s): ResponsiveCssCompiler => new ResponsiveCssCompiler(
            $s->get(CssRuleBuilder::class),
            $s->get(BreakpointRegistry::class),
            $s->get(CssVariableManager::class),
            $s->get(GlobalClassRepository::class),
            $s->get(ThemeStyleEngine::class),
        ));
        $c->set(DerivedCssCacheStore::class, static fn(ServiceContainer $s): DerivedCssCacheStore => new DerivedCssCacheStore($s->get(ResponsiveCssCompiler::class)));
        $c->set(FrontendStyleEnqueuer::class, static fn(ServiceContainer $s): FrontendStyleEnqueuer => new FrontendStyleEnqueuer(
            $s->get(SettingsRepository::class),
            $s->get(PageContentRepository::class),
            $s->get(ResponsiveCssCompiler::class),
            $s->get(DerivedCssCacheStore::class),
            $s->get(CustomFontStore::class),
        ));
        $c->set(StyleAbilities::class, static fn(ServiceContainer $s): StyleAbilities => new StyleAbilities(
            $s->get(BreakpointRegistry::class),
            $s->get(CssVariableManager::class),
            $s->get(ColorPaletteRepository::class),
            $s->get(GlobalClassRepository::class),
            $s->get(ThemeStyleEngine::class),
            $s->get(CustomFontStore::class),
            $s->get(ResponsiveCssCompiler::class),
            $s->get(VariableRenamePropagator::class),
        ));
    }

    private function registerContentAndMcpServices(): void
    {
        $c = $this->container;
        $c->set(ElementTreeNormalizer::class, static fn(): ElementTreeNormalizer => new ElementTreeNormalizer());
        $c->set(ElementTreeValidator::class, static fn(): ElementTreeValidator => new ElementTreeValidator());
        $c->set(ElementRegistry::class, static fn(ServiceContainer $s): ElementRegistry => ElementCatalogBootstrap::createDefaultRegistry(
            static fn(): bool => (bool) $s->get(SettingsRepository::class)->get('enable_dynamic_php', false),
            $s->get(CodeSignatureGuard::class),
            static function () use ($s): bool {
                $disabled = (bool) $s->get(SettingsRepository::class)->get('disable_lazy_load', false);
                if (!$disabled && function_exists('is_singular') && is_singular() && function_exists('get_queried_object_id')) {
                    $postId = (int) get_queried_object_id();
                    if ($postId > 0) {
                        $ps = $s->get(PageSettingsRepository::class)->get($postId);
                        $disabled = isset($ps['disable_lazy_load']) && (bool) $ps['disable_lazy_load'];
                    }
                }
                return $disabled;
            },
        ));
        $c->set(PageContentRepository::class, static fn(): PageContentRepository => new PageContentRepository());
        $c->set(PageRevisionRepository::class, static fn(): PageRevisionRepository => new PageRevisionRepository());
        $c->set(PageSettingsRepository::class, static fn(): PageSettingsRepository => new PageSettingsRepository());
        $c->set(ComponentRepository::class, static fn(): ComponentRepository => new ComponentRepository());
        $c->set(ComponentPropertyResolver::class, static fn(): ComponentPropertyResolver => new ComponentPropertyResolver());
        $c->set(CodeSignatureGuard::class, static fn(): CodeSignatureGuard => new CodeSignatureGuard());
        $c->set(DynamicDataParser::class, static fn(): DynamicDataParser => new DynamicDataParser());
        $c->set(QueryLoopEngine::class, static fn(): QueryLoopEngine => new QueryLoopEngine());
        $c->set(TemplateConditionEvaluator::class, static fn(): TemplateConditionEvaluator => new TemplateConditionEvaluator());
        $c->set(TemplateResolver::class, static fn(ServiceContainer $s): TemplateResolver => new TemplateResolver($s->get(TemplateConditionEvaluator::class)));
        $c->set(SaveCoordinator::class, static fn(ServiceContainer $s): SaveCoordinator => new SaveCoordinator(
            $s->get(PageContentRepository::class),
            $s->get(ElementTreeNormalizer::class),
            $s->get(ElementTreeValidator::class),
            $s->get(ElementRegistry::class),
        ));
        $c->set(ElementTreeRenderer::class, static fn(ServiceContainer $s): ElementTreeRenderer => new ElementTreeRenderer(
            $s->get(ElementRegistry::class),
            $s->get(DynamicDataParser::class),
            $s->get(QueryLoopEngine::class),
        ));
        $c->set(PageRenderer::class, static fn(ServiceContainer $s): PageRenderer => new PageRenderer($s->get(PageContentRepository::class), $s->get(ElementTreeRenderer::class)));
        $c->set(PopupRenderer::class, static fn(ServiceContainer $s): PopupRenderer => new PopupRenderer(
            $s->get(PageRenderer::class),
            $s->get(TemplateResolver::class),
        ));
        $c->set(BuilderBootstrap::class, static fn(ServiceContainer $s): BuilderBootstrap => new BuilderBootstrap(
            $s->get(PageContentRepository::class),
            $s->get(ElementRegistry::class),
            $s->get(StyleAbilities::class),
        ));
        $c->set(PackageExporter::class, static fn(ServiceContainer $s): PackageExporter => new PackageExporter(
            $s->get(PageContentRepository::class),
            $s->get(BreakpointRegistry::class),
            $s->get(CssVariableManager::class),
            $s->get(ColorPaletteRepository::class),
            $s->get(GlobalClassRepository::class),
            $s->get(ThemeStyleEngine::class),
            $s->get(CustomFontStore::class),
            $s->get(ComponentRepository::class),
        ));
        $c->set(StandaloneThemeCompiler::class, static fn(ServiceContainer $s): StandaloneThemeCompiler => new StandaloneThemeCompiler(
            $s->get(PageContentRepository::class),
            $s->get(PageRenderer::class),
            $s->get(ResponsiveCssCompiler::class),
        ));
        $c->set(PageAbilities::class, static fn(ServiceContainer $s): PageAbilities => new PageAbilities(
            $s->get(PageContentRepository::class),
            $s->get(SaveCoordinator::class),
            $s->get(ElementTreeValidator::class),
            $s->get(ElementRegistry::class),
        ));
        $c->set(TemplateAbilities::class, static fn(ServiceContainer $s): TemplateAbilities => new TemplateAbilities($s->get(SaveCoordinator::class)));
        $c->set(TimelineRepository::class, static fn(): TimelineRepository => new TimelineRepository());
        $c->set(GsapConfigSerializer::class, static fn(): GsapConfigSerializer => new GsapConfigSerializer());
        $c->set(GsapAssetEnqueuer::class, static fn(ServiceContainer $s): GsapAssetEnqueuer => new GsapAssetEnqueuer(
            $s->get(TimelineRepository::class),
            $s->get(GsapConfigSerializer::class),
            $s->get(TemplateResolver::class),
        ));
        $c->set(DatabaseMigrator::class, static fn(): DatabaseMigrator => new DatabaseMigrator());
        $c->set(FormSubmissionHandler::class, static fn(): FormSubmissionHandler => new FormSubmissionHandler());
        $c->set(PackageImporter::class, static fn(ServiceContainer $s): PackageImporter => new PackageImporter(
            $s->get(SaveCoordinator::class),
            $s->get(BreakpointRegistry::class),
            $s->get(CssVariableManager::class),
            $s->get(ColorPaletteRepository::class),
            $s->get(GlobalClassRepository::class),
            $s->get(ThemeStyleEngine::class),
            $s->get(CustomFontStore::class),
            $s->get(ComponentRepository::class),
        ));
        $c->set(PageTools::class, static fn(ServiceContainer $s): PageTools => new PageTools(
            $s->get(PageAbilities::class),
            $s->get(ElementRegistry::class),
            $s->get(PageRenderer::class),
        ));
        $c->set(StyleTools::class, static fn(ServiceContainer $s): StyleTools => new StyleTools(
            $s->get(StyleAbilities::class),
            $s->get(ColorPaletteRepository::class),
        ));
        $c->set(WorkflowTools::class, static fn(ServiceContainer $s): WorkflowTools => new WorkflowTools(
            $s->get(ComponentRepository::class),
            $s->get(TemplateAbilities::class),
            $s->get(TimelineRepository::class),
            $s->get(PackageExporter::class),
            $s->get(StandaloneThemeCompiler::class),
        ));
        $c->set(McpAuthGuard::class, static fn(ServiceContainer $s): McpAuthGuard => new McpAuthGuard($s->get(SettingsRepository::class)));
        $c->set(McpToolRegistry::class, static fn(ServiceContainer $s): McpToolRegistry => new McpToolRegistry(
            $s->get(PageTools::class),
            $s->get(StyleTools::class),
            $s->get(WorkflowTools::class),
        ));
        $c->set(McpDispatcher::class, static fn(ServiceContainer $s): McpDispatcher => new McpDispatcher($s->get(McpToolRegistry::class)));
        $c->set(McpController::class, static fn(ServiceContainer $s): McpController => new McpController($s->get(McpAuthGuard::class), $s->get(McpDispatcher::class)));
        $c->set(SettingsController::class, static fn(ServiceContainer $s): SettingsController => new SettingsController($s->get(SettingsRepository::class), $s->get(SystemInfoService::class)));
        $c->set(PageContentController::class, static fn(ServiceContainer $s): PageContentController => new PageContentController($s->get(PageContentRepository::class), $s->get(SaveCoordinator::class)));
        $c->set(PageSettingsController::class, static fn(ServiceContainer $s): PageSettingsController => new PageSettingsController($s->get(PageSettingsRepository::class)));
        $c->set(PageSwitcherController::class, static fn(): PageSwitcherController => new PageSwitcherController());
        $c->set(ElementsController::class, static fn(ServiceContainer $s): ElementsController => new ElementsController($s->get(ElementRegistry::class)));
        $c->set(ComponentsController::class, static fn(ServiceContainer $s): ComponentsController => new ComponentsController(
            $s->get(ComponentRepository::class),
            $s->get(SaveCoordinator::class),
        ));
        $c->set(StylesController::class, static fn(ServiceContainer $s): StylesController => new StylesController(
            $s->get(StyleAbilities::class),
            $s->get(BreakpointRegistry::class),
            $s->get(CssVariableManager::class),
            $s->get(ColorPaletteRepository::class),
            $s->get(GlobalClassRepository::class),
        ));
        $c->set(MotionController::class, static fn(ServiceContainer $s): MotionController => new MotionController($s->get(TimelineRepository::class)));
        $c->set(BuilderToolsController::class, static fn(ServiceContainer $s): BuilderToolsController => new BuilderToolsController(
            $s->get(PageContentRepository::class),
            $s->get(PageRevisionRepository::class),
            $s->get(SaveCoordinator::class),
            $s->get(TimelineRepository::class),
            $s->get(GlobalClassRepository::class),
            $s->get(CssVariableManager::class),
        ));
        $c->set(ExportController::class, static fn(ServiceContainer $s): ExportController => new ExportController(
            $s->get(PackageExporter::class),
            $s->get(PackageImporter::class),
            $s->get(StandaloneThemeCompiler::class),
        ));
        $c->set(SubmissionsController::class, static fn(): SubmissionsController => new SubmissionsController());
        $c->set(AdminToolsController::class, static fn(ServiceContainer $s): AdminToolsController => new AdminToolsController(
            $s->get(DerivedCssCacheStore::class),
            $s->get(ComponentRepository::class),
            $s->get(SettingsRepository::class),
            $s->get(McpToolRegistry::class),
        ));
        $c->set(PersonalityController::class, static fn(ServiceContainer $s): PersonalityController => new PersonalityController(
            $s->get(JokeCacheService::class),
            $s->get(SettingsRepository::class),
        ));
        $c->set(AiChatController::class, static fn(ServiceContainer $s): AiChatController => new AiChatController(
            $s->get(SettingsRepository::class),
            $s->get(McpToolRegistry::class),
        ));
        $c->set(RestRouteRegistrar::class, static fn(ServiceContainer $s): RestRouteRegistrar => new RestRouteRegistrar([
            $s->get(SettingsController::class),
            $s->get(PageContentController::class),
            $s->get(PageSettingsController::class),
            $s->get(PageSwitcherController::class),
            $s->get(ElementsController::class),
            $s->get(ComponentsController::class),
            $s->get(StylesController::class),
            $s->get(MotionController::class),
            $s->get(BuilderToolsController::class),
            $s->get(ExportController::class),
            $s->get(SubmissionsController::class),
            $s->get(AdminToolsController::class),
            $s->get(PersonalityController::class),
            $s->get(AiChatController::class),
            $s->get(McpController::class),
        ]));
    }

    private function registerHooks(): void
    {
        $this->container->get(ThemeSetup::class)->register();
        $this->container->get(FrontendSettingsHooks::class)->register();
        $this->container->get(SeoHeadRenderer::class)->register();
        $this->container->get(CapabilityManager::class)->register();
        $this->container->get(AdminMenuRegistrar::class)->register();
        $this->container->get(TemplatePostType::class)->register();
        $this->container->get(WooBootstrap::class)->register();
        $this->container->get(BuilderBootstrap::class)->register();
        $this->container->get(PopupRenderer::class)->register();
        $this->container->get(FrontendStyleEnqueuer::class)->register();
        $this->container->get(GsapAssetEnqueuer::class)->register();
        $this->container->get(DatabaseMigrator::class)->register();
        $this->container->get(FormSubmissionHandler::class)->register();
        $this->container->get(RestRouteRegistrar::class)->register();
        $this->container->get(RagnamoxCliCommand::class)->register();
    }
}
