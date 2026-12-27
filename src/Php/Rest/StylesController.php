<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Abilities\StyleAbilities;
use Ragnamok\Core\CapabilityManager;
use Ragnamok\Styling\BreakpointRegistry;
use Ragnamok\Styling\ColorPaletteRepository;
use Ragnamok\Styling\CssVariableManager;
use Ragnamok\Styling\GlobalClassRepository;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class StylesController extends BaseController
{
    public function __construct(
        private readonly StyleAbilities $styleAbilities,
        private readonly BreakpointRegistry $breakpoints,
        private readonly CssVariableManager $variables,
        private readonly ColorPaletteRepository $palettes,
        private readonly GlobalClassRepository $globalClasses,
    ) {
    }

    public function registerRoutes(): void
    {
        $canUse = fn(): bool => CapabilityManager::currentUserCan(CapabilityManager::CAP_USE_BUILDER);
        $canEdit = fn(): bool => CapabilityManager::canMutateStructure(CapabilityManager::CAP_EDIT_GLOBAL_STYLES);

        register_rest_route(self::NAMESPACE, '/styles/global', [
            ['methods' => WP_REST_Server::READABLE, 'callback' => fn(): WP_REST_Response => $this->ok($this->styleAbilities->getGlobalStyles()), 'permission_callback' => $canUse],
        ]);
        register_rest_route(self::NAMESPACE, '/styles/variables', [
            ['methods' => WP_REST_Server::EDITABLE, 'callback' => [$this, 'saveVariables'], 'permission_callback' => $canEdit],
        ]);
        register_rest_route(self::NAMESPACE, '/styles/palettes', [
            ['methods' => WP_REST_Server::EDITABLE, 'callback' => [$this, 'savePalettes'], 'permission_callback' => $canEdit],
        ]);
        register_rest_route(self::NAMESPACE, '/styles/global-classes', [
            ['methods' => WP_REST_Server::EDITABLE, 'callback' => [$this, 'saveGlobalClasses'], 'permission_callback' => $canEdit],
        ]);
        register_rest_route(self::NAMESPACE, '/styles/theme-styles', [
            ['methods' => WP_REST_Server::EDITABLE, 'callback' => [$this, 'saveThemeStyles'], 'permission_callback' => $canEdit],
        ]);
        register_rest_route(self::NAMESPACE, '/styles/breakpoints', [
            ['methods' => WP_REST_Server::EDITABLE, 'callback' => [$this, 'saveBreakpoints'], 'permission_callback' => $canEdit],
        ]);
        register_rest_route(self::NAMESPACE, '/styles/fonts', [
            ['methods' => WP_REST_Server::EDITABLE, 'callback' => [$this, 'saveFonts'], 'permission_callback' => $canEdit],
        ]);
        register_rest_route(self::NAMESPACE, '/styles/variables/rename', [
            ['methods' => WP_REST_Server::CREATABLE, 'callback' => [$this, 'renameVariable'], 'permission_callback' => $canEdit],
        ]);
        register_rest_route(self::NAMESPACE, '/styles/compile-preview', [
            ['methods' => WP_REST_Server::CREATABLE, 'callback' => [$this, 'compilePreview'], 'permission_callback' => $canEdit],
        ]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function saveVariables(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $vars = isset($body['variables']) && is_array($body['variables']) ? array_values($body['variables']) : [];
        $saved = $this->variables->save($vars);
        do_action('ragnamok_global_styles_updated');
        return $this->ok(['saved' => $saved, 'variables' => $this->variables->getAll()]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function savePalettes(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $palettes = isset($body['palettes']) && is_array($body['palettes']) ? array_values($body['palettes']) : [];
        $saved = $this->palettes->save($palettes);
        do_action('ragnamok_global_styles_updated');
        return $this->ok(['saved' => $saved, 'palettes' => $this->palettes->getAll()]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function saveGlobalClasses(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $classes = isset($body['classes']) && is_array($body['classes']) ? array_values($body['classes']) : [];
        $saved = $this->globalClasses->save($classes);
        do_action('ragnamok_global_styles_updated');
        return $this->ok(['saved' => $saved, 'classes' => $this->globalClasses->getAll()]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function saveThemeStyles(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $styles = isset($body['themeStyles']) && is_array($body['themeStyles']) ? $body['themeStyles'] : [];
        $res = $this->styleAbilities->updateThemeStyles($styles);
        return $this->ok($res);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function saveBreakpoints(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $bps = isset($body['breakpoints']) && is_array($body['breakpoints']) ? array_values($body['breakpoints']) : [];
        $saved = $this->breakpoints->save($bps);
        do_action('ragnamok_global_styles_updated');
        return $this->ok(['saved' => $saved, 'breakpoints' => $this->breakpoints->getAll()]);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function saveFonts(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $fonts = isset($body['fonts']) && is_array($body['fonts']) ? array_values($body['fonts']) : [];
        return $this->ok($this->styleAbilities->saveFonts($fonts));
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function renameVariable(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $oldName = isset($body['oldName']) && is_string($body['oldName']) ? $body['oldName'] : '';
        $newName = isset($body['newName']) && is_string($body['newName']) ? $body['newName'] : '';
        $res = $this->styleAbilities->renameCssVariable($oldName, $newName);
        return $this->ok($res);
    }

    /** @param WP_REST_Request<array<string, mixed>> $request */
    public function compilePreview(WP_REST_Request $request): WP_REST_Response
    {
        $body = $this->jsonBody($request);
        $elements = isset($body['elements']) && is_array($body['elements']) ? array_values($body['elements']) : [];
        return $this->ok(['css' => $this->styleAbilities->compilePreviewCss($elements)]);
    }
}
